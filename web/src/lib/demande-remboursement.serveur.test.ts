import { beforeEach, describe, expect, it, vi } from "vitest"

// US-11 (#76) : base simulée. Une seule inscription (id 10), qui appartient au
// compte 7; findFirst applique le filtre par compte comme le ferait PostgreSQL.
type Demande = { demandeId: number; statut: string; montantCents: number; demandeLe: Date }

const base = vi.hoisted(() => ({
  inscription: null as null | Record<string, unknown>,
  proprietaire: 7,
  demandes: [] as Demande[],
  journal: [] as string[],
  create: vi.fn(),
}))

vi.mock("@/lib/db", () => {
  const tx = {
    $queryRaw: vi.fn(async (parties: TemplateStringsArray) => {
      base.journal.push(parties.join("?"))
      return []
    }),
    inscriptionEleve: {
      findFirst: vi.fn(
        async ({ where }: { where: { inscriptionId: number; commande: { compteId: number } } }) => {
          if (!base.inscription) return null
          if (where.inscriptionId !== 10 || where.commande.compteId !== base.proprietaire) return null
          return { ...base.inscription, demandesRemboursement: base.demandes }
        },
      ),
    },
    demandeRemboursement: { create: base.create },
  }
  return { prisma: { $transaction: vi.fn(async (f: (t: typeof tx) => unknown) => f(tx)) } }
})

import { MESSAGE_DELAI_DEPASSE, MESSAGE_VERSEMENTS } from "./remboursement"
import { MESSAGE_INTROUVABLE, demanderRemboursement, schemaDemande } from "./demande-remboursement.serveur"

const DEBUT = new Date("2027-01-15T00:00:00.000Z")
const AVANT = new Date("2027-01-01T17:00:00.000Z") // jour −14 : 100 %
const JOUR_15 = new Date("2027-01-30T17:00:00.000Z") // jour +15 : refus

beforeEach(() => {
  base.inscription = {
    statut: "CONFIRMEE",
    prixInscriptionCents: 10000,
    rabaisCents: 0,
    tpsCents: 500,
    tvqCents: 998,
    commandeId: 3,
    commande: { statut: "PAYEE", modePaiement: "UNIQUE" },
    cours: { dateDebutSession: DEBUT },
  }
  base.demandes = []
  base.journal = []
  base.create.mockReset()
  base.create.mockImplementation(async ({ data }: { data: { montantCents: number } }) => ({
    demandeId: 99,
    montantCents: data.montantCents,
  }))
})

const motif = "Mon enfant déménage."

describe("demanderRemboursement", () => {
  it("crée une demande DEMANDEE avec le montant calculé côté serveur", async () => {
    const r = await demanderRemboursement(7, { inscriptionId: "10", motif }, AVANT)
    expect(r).toEqual({ ok: true, demandeId: 99, montantCents: 11498 })
    expect(base.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { commandeId: 3, inscriptionId: 10, motif, montantCents: 11498, statut: "DEMANDEE" },
      }),
    )
  })

  it("verrouille l'inscription du compte (FOR UPDATE) avant de vérifier", async () => {
    await demanderRemboursement(7, { inscriptionId: 10, motif }, AVANT)
    expect(base.journal).toHaveLength(1)
    expect(base.journal[0]).toMatch(/FOR UPDATE/)
    expect(base.journal[0]).toMatch(/"compteId" = \?/)
  })

  it("refuse l'inscription d'un autre compte (IDOR)", async () => {
    const r = await demanderRemboursement(8, { inscriptionId: 10, motif }, AVANT)
    expect(r).toEqual({ ok: false, message: MESSAGE_INTROUVABLE })
    expect(base.create).not.toHaveBeenCalled()
  })

  it("refuse une commande payée en versements", async () => {
    base.inscription!.commande = { statut: "EN_COURS_VERSEMENTS", modePaiement: "VERSEMENTS_MENSUELS" }
    const r = await demanderRemboursement(7, { inscriptionId: 10, motif }, AVANT)
    expect(r).toEqual({ ok: false, message: MESSAGE_VERSEMENTS })
    expect(base.create).not.toHaveBeenCalled()
  })

  it("refuse un doublon quand une demande est déjà en cours", async () => {
    base.demandes = [{ demandeId: 1, statut: "DEMANDEE", montantCents: 11498, demandeLe: AVANT }]
    const r = await demanderRemboursement(7, { inscriptionId: 10, motif }, AVANT)
    expect(r.ok).toBe(false)
    expect(base.create).not.toHaveBeenCalled()
  })

  it("accepte une nouvelle demande après un refus", async () => {
    base.demandes = [{ demandeId: 1, statut: "REFUSEE", montantCents: 11498, demandeLe: AVANT }]
    expect((await demanderRemboursement(7, { inscriptionId: 10, motif }, AVANT)).ok).toBe(true)
  })

  it("refuse au jour +15 avec le message exact du critère", async () => {
    const r = await demanderRemboursement(7, { inscriptionId: 10, motif }, JOUR_15)
    expect(r).toEqual({ ok: false, message: MESSAGE_DELAI_DEPASSE })
    expect(base.create).not.toHaveBeenCalled()
  })

  it("refuse un motif trop court sans ouvrir de transaction", async () => {
    const r = await demanderRemboursement(7, { inscriptionId: 10, motif: "  ab  " }, AVANT)
    expect(r).toEqual({ ok: false, message: "Le motif doit contenir au moins 5 caractères." })
    expect(base.journal).toHaveLength(0)
  })
})

describe("schemaDemande", () => {
  it("nettoie le motif et garde les sauts de ligne", () => {
    const r = schemaDemande.parse({ inscriptionId: "4", motif: "  Ligne 1\u0007\nLigne 2  " })
    expect(r).toEqual({ inscriptionId: 4, motif: "Ligne 1\nLigne 2" })
  })

  it("accepte 500 caractères et refuse 501", () => {
    expect(schemaDemande.safeParse({ inscriptionId: 1, motif: "a".repeat(500) }).success).toBe(true)
    expect(schemaDemande.safeParse({ inscriptionId: 1, motif: "a".repeat(501) }).success).toBe(false)
  })

  it("accepte 5 caractères et refuse 4", () => {
    expect(schemaDemande.safeParse({ inscriptionId: 1, motif: "abcde" }).success).toBe(true)
    expect(schemaDemande.safeParse({ inscriptionId: 1, motif: "abcd" }).success).toBe(false)
  })

  it("refuse un identifiant non numérique", () => {
    expect(schemaDemande.safeParse({ inscriptionId: "abc", motif }).success).toBe(false)
  })
})

describe("schemaDemande : messages en français", () => {
  it("explique un motif absent et un identifiant invalide", () => {
    const r = schemaDemande.safeParse({ inscriptionId: null, motif: null })
    expect(r.success).toBe(false)
    expect(r.error?.issues.map((i) => i.message)).toEqual(["Inscription invalide.", "Le motif est obligatoire."])
  })
})
