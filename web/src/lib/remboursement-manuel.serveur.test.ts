import { beforeEach, describe, expect, it, vi } from "vitest"
import { Prisma } from "@/generated/prisma/client"

// #148 : remboursement fait à la main dans Stripe, enregistré par l'admin.
// Base simulée : une commande (3), une inscription (11) et ses demandes.
const etat = vi.hoisted(() => ({
  inscription: null as null | {
    statut: string
    commandeId: number
    prixInscriptionCents: number
    rabaisCents: number
    tpsCents: number
    tvqCents: number
  },
  commandeStatut: "EN_COURS_VERSEMENTS",
  // Autres inscriptions de la commande encore actives.
  autresActives: 0,
  demandes: [] as {
    demandeId: number
    commandeId: number
    inscriptionId: number
    statut: string
    montantCents: number
    motif: string
    stripeRefundId: string | null
    traiteLe: Date | null
  }[],
  journal: [] as string[],
}))

vi.mock("@/lib/stripe", () => ({ stripe: () => ({}) }))

vi.mock("@/lib/db", () => {
  const demandesActives = () =>
    etat.demandes.filter((d) => d.statut === "DEMANDEE" || d.statut === "APPROUVEE")
  const tx = {
    $queryRaw: vi.fn(async (sql: TemplateStringsArray) => {
      etat.journal.push(sql.join("?").includes('"Commande"') ? "verrou.commande" : "verrou.inscription")
      return []
    }),
    inscriptionEleve: {
      findUnique: vi.fn(async () => etat.inscription && { commandeId: etat.inscription.commandeId }),
      findUniqueOrThrow: vi.fn(async () => {
        etat.journal.push("lecture.inscription")
        return {
          ...etat.inscription!,
          commande: { statut: etat.commandeStatut },
          demandesRemboursement: demandesActives().map((d) => ({ demandeId: d.demandeId })),
        }
      }),
      update: vi.fn(async ({ data }: { data: { statut: string } }) => {
        etat.inscription!.statut = data.statut
        return {}
      }),
      count: vi.fn(
        async () =>
          etat.autresActives + (["REMBOURSEE", "ANNULEE"].includes(etat.inscription!.statut) ? 0 : 1),
      ),
    },
    commande: {
      update: vi.fn(async ({ data }: { data: { statut: string } }) => {
        etat.commandeStatut = data.statut
        return {}
      }),
    },
    demandeRemboursement: {
      create: vi.fn(async ({ data }: { data: (typeof etat.demandes)[number] }) => {
        if (data.stripeRefundId && etat.demandes.some((d) => d.stripeRefundId === data.stripeRefundId)) {
          throw new Prisma.PrismaClientKnownRequestError("Unique", { code: "P2002", clientVersion: "test" })
        }
        etat.demandes.push({ ...data, demandeId: etat.demandes.length + 1 })
        return {}
      }),
      findUnique: vi.fn(async ({ where }: { where: { demandeId: number } }) => {
        const d = etat.demandes.find((x) => x.demandeId === where.demandeId)
        return d && { ...d, commande: { modePaiement: "UNIQUE" } }
      }),
      findUniqueOrThrow: vi.fn(async ({ where }: { where: { demandeId: number } }) => {
        const d = etat.demandes.find((x) => x.demandeId === where.demandeId)!
        return { ...d, inscription: { statut: etat.inscription!.statut } }
      }),
      update: vi.fn(
        async ({ where, data }: { where: { demandeId: number }; data: Record<string, unknown> }) => {
          Object.assign(etat.demandes.find((x) => x.demandeId === where.demandeId)!, data)
          return {}
        },
      ),
    },
  }
  return {
    prisma: {
      ...tx,
      $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
    },
  }
})

const { enregistrerRemboursementManuel, marquerDemandeRembourseeManuellement, marquerDemandeRemboursee } =
  await import("./remboursement-admin.serveur")
const { prisma } = (await import("@/lib/db")) as unknown as {
  prisma: { $transaction: ReturnType<typeof vi.fn> }
}

// Montant payé = 10000 − 1000 + 450 + 898 = 10348 cents.
const entree = { inscriptionId: "11", montant: "103,48", motif: "Déménagement à Québec", referenceStripe: "re_ABC1" }

beforeEach(() => {
  vi.clearAllMocks()
  etat.inscription = {
    statut: "CONFIRMEE",
    commandeId: 3,
    prixInscriptionCents: 10000,
    rabaisCents: 1000,
    tpsCents: 450,
    tvqCents: 898,
  }
  etat.commandeStatut = "EN_COURS_VERSEMENTS"
  etat.autresActives = 0
  etat.demandes = []
  etat.journal = []
})

describe("enregistrerRemboursementManuel (#148)", () => {
  it("garde la trace (demande REMBOURSEE) et libère la place; commande REMBOURSEE si c'était la dernière", async () => {
    const r = await enregistrerRemboursementManuel(entree)
    expect(r.ok).toBe(true)
    expect(etat.demandes).toEqual([
      expect.objectContaining({
        commandeId: 3,
        inscriptionId: 11,
        statut: "REMBOURSEE",
        montantCents: 10348,
        motif: "Déménagement à Québec",
        stripeRefundId: "re_ABC1",
        traiteLe: expect.any(Date),
      }),
    ])
    expect(etat.inscription!.statut).toBe("REMBOURSEE")
    expect(etat.commandeStatut).toBe("REMBOURSEE")
  })

  it("garde la commande en cours si d'autres inscriptions sont actives", async () => {
    etat.autresActives = 1
    const r = await enregistrerRemboursementManuel({ ...entree, montant: "50" })
    expect(r.ok).toBe(true)
    expect(etat.inscription!.statut).toBe("REMBOURSEE")
    expect(etat.commandeStatut).toBe("EN_COURS_VERSEMENTS")
    expect(etat.demandes[0]!.montantCents).toBe(5000)
  })

  it("verrouille la commande puis l'inscription (ordre des webhooks) avant de relire", async () => {
    await enregistrerRemboursementManuel(entree)
    expect(etat.journal.slice(0, 3)).toEqual(["verrou.commande", "verrou.inscription", "lecture.inscription"])
  })

  it("référence Stripe facultative : vide → aucune référence", async () => {
    const r = await enregistrerRemboursementManuel({ ...entree, referenceStripe: "  " })
    expect(r.ok).toBe(true)
    expect(etat.demandes[0]!.stripeRefundId).toBeNull()
  })

  it.each([
    ["montant invalide", { montant: "12,345" }, /Montant invalide/],
    ["montant négatif", { montant: "-5" }, /Montant invalide/],
    ["montant nul", { montant: "0" }, /Montant invalide/],
    ["motif trop court", { motif: "abc" }, /au moins 5/],
    ["référence mal formée", { referenceStripe: "ch_123" }, /re_/],
  ])("refuse une saisie invalide : %s", async (_cas, modif, message) => {
    const r = await enregistrerRemboursementManuel({ ...entree, ...modif })
    expect(r).toEqual({ ok: false, message: expect.stringMatching(message) })
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it("refuse un montant supérieur au montant payé (snapshot RM-08)", async () => {
    const r = await enregistrerRemboursementManuel({ ...entree, montant: "103,49" })
    expect(r).toEqual({ ok: false, message: expect.stringContaining("dépasse") })
    expect(etat.inscription!.statut).toBe("CONFIRMEE")
  })

  it("refuse une inscription qui n'est plus active ou une commande annulée", async () => {
    etat.inscription!.statut = "REMBOURSEE"
    expect((await enregistrerRemboursementManuel(entree)).ok).toBe(false)
    etat.inscription!.statut = "CONFIRMEE"
    etat.commandeStatut = "ANNULEE"
    expect((await enregistrerRemboursementManuel(entree)).ok).toBe(false)
    expect(etat.demandes).toHaveLength(0)
  })

  it("refuse si une demande du parent est déjà en cours", async () => {
    etat.demandes.push({
      demandeId: 1, commandeId: 3, inscriptionId: 11, statut: "DEMANDEE",
      montantCents: 8795, motif: "Blessure", stripeRefundId: null, traiteLe: null,
    })
    const r = await enregistrerRemboursementManuel(entree)
    expect(r).toEqual({ ok: false, message: expect.stringContaining("déjà en cours") })
    expect(etat.inscription!.statut).toBe("CONFIRMEE")
  })

  it("inscription introuvable : message, rien n'est créé", async () => {
    etat.inscription = null
    const r = await enregistrerRemboursementManuel(entree)
    expect(r.ok).toBe(false)
    expect(etat.demandes).toHaveLength(0)
  })

  it("référence Stripe déjà enregistrée (P2002) : message, pas d'exception", async () => {
    etat.demandes.push({
      demandeId: 1, commandeId: 9, inscriptionId: 40, statut: "REMBOURSEE",
      montantCents: 100, motif: "Autre", stripeRefundId: "re_ABC1", traiteLe: new Date(),
    })
    const r = await enregistrerRemboursementManuel(entree)
    expect(r).toEqual({ ok: false, message: expect.stringContaining("déjà enregistrée") })
  })

  it("erreur de la base : message à l'admin, pas d'exception", async () => {
    prisma.$transaction.mockRejectedValueOnce(new Error("Délai dépassé"))
    vi.spyOn(console, "error").mockImplementation(() => {})
    const r = await enregistrerRemboursementManuel(entree)
    expect(r).toEqual({ ok: false, message: expect.stringContaining("Rien n'a été modifié") })
  })
})

describe("marquerDemandeRembourseeManuellement (#148, demande sans PaymentIntent)", () => {
  beforeEach(() => {
    etat.commandeStatut = "PAYEE"
    etat.demandes.push({
      demandeId: 1, commandeId: 3, inscriptionId: 11, statut: "DEMANDEE",
      montantCents: 8795, motif: "Blessure", stripeRefundId: null, traiteLe: null,
    })
  })

  it("DEMANDEE → REMBOURSEE avec la référence, place libérée", async () => {
    const r = await marquerDemandeRembourseeManuellement(1, { referenceStripe: "re_X9" })
    expect(r.ok).toBe(true)
    expect(etat.demandes[0]).toMatchObject({ statut: "REMBOURSEE", stripeRefundId: "re_X9" })
    expect(etat.inscription!.statut).toBe("REMBOURSEE")
    expect(etat.commandeStatut).toBe("REMBOURSEE")
    expect(etat.journal.slice(0, 2)).toEqual(["verrou.commande", "verrou.inscription"])
  })

  it("refuse une demande déjà traitée ou inconnue", async () => {
    etat.demandes[0]!.statut = "APPROUVEE"
    expect((await marquerDemandeRembourseeManuellement(1, {})).ok).toBe(false)
    expect((await marquerDemandeRembourseeManuellement(99, {})).ok).toBe(false)
    expect(etat.inscription!.statut).toBe("CONFIRMEE")
  })

  it("refuse une référence mal formée sans toucher la base", async () => {
    const r = await marquerDemandeRembourseeManuellement(1, { referenceStripe: "pi_1" })
    expect(r.ok).toBe(false)
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})

describe("marquerDemandeRemboursee : référence null (#148)", () => {
  it("garde la référence déjà enregistrée", async () => {
    etat.demandes.push({
      demandeId: 1, commandeId: 3, inscriptionId: 11, statut: "APPROUVEE",
      montantCents: 8795, motif: "Blessure", stripeRefundId: "re_existant", traiteLe: null,
    })
    await marquerDemandeRemboursee(prisma as never, 1, null)
    expect(etat.demandes[0]).toMatchObject({ statut: "REMBOURSEE", stripeRefundId: "re_existant" })
  })
})
