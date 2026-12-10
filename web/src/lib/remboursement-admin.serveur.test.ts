import { beforeEach, describe, expect, it, vi } from "vitest"

// US-12 (#77, #78) : traitement des demandes, base et Stripe simulés.
type Demande = {
  demandeId: number
  commandeId: number
  inscriptionId: number
  montantCents: number
  statut: string
  traiteLe: Date | null
  stripeRefundId: string | null
}

const etat = vi.hoisted(() => ({
  demande: null as Demande | null,
  // L'inscription et la commande sont-elles encore remboursables ?
  remboursable: true,
  paymentIntentId: "pi_1" as string | null,
  inscriptionsActivesRestantes: 0,
  modePaiement: "UNIQUE" as string,
  versements: [] as {
    paiementId: number
    montantCents: number
    dateEcheance: Date
    stripePaymentIntentId: string | null
    stripeInvoiceId: string | null
  }[],
  autresInscriptions: [] as { inscriptionId: number }[],
  journal: [] as string[],
  remboursementsExistants: [] as {
    id: string
    amount: number
    status: string
    paymentIntent: string
    metadata: Record<string, string>
  }[],
}))

vi.mock("@/lib/stripe", () => {
  const refunds = {
    create: vi.fn(async () => {
      etat.journal.push("stripe.refunds.create")
      return { id: "re_1" }
    }),
    list: vi.fn(async ({ payment_intent }: { payment_intent: string }) => ({
      data: etat.remboursementsExistants.filter((r) => r.paymentIntent === payment_intent),
    })),
  }
  const subscriptions = {
    cancel: vi.fn(async () => {
      etat.journal.push("stripe.subscriptions.cancel")
      return {}
    }),
  }
  const invoicePayments = { list: vi.fn(async () => ({ data: [{ payment: { payment_intent: "pi_facture" } }] })) }
  return { stripe: () => ({ refunds, subscriptions, invoicePayments }), __refunds: refunds, __subscriptions: subscriptions }
})

// updateMany conditionnel simulé : applique `data` seulement si `where` correspond.
function correspond(where: Record<string, unknown>): boolean {
  const d = etat.demande
  if (!d) return false
  if (where.statut !== undefined && where.statut !== d.statut) return false
  if ("stripeRefundId" in where && where.stripeRefundId !== d.stripeRefundId) return false
  if (where.inscription && !etat.remboursable) return false
  return true
}

vi.mock("@/lib/db", () => {
  const demandeRemboursement = {
    findUnique: vi.fn(async () => etat.demande && { ...etat.demande, commande: { modePaiement: etat.modePaiement } }),
    findUniqueOrThrow: vi.fn(async () => ({
      ...etat.demande!,
      commande: { stripeSubscriptionId: "sub_1", paiements: etat.versements },
    })),
    updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Partial<Demande> }) => {
      if (!correspond(where)) return { count: 0 }
      Object.assign(etat.demande!, data)
      return { count: 1 }
    }),
    update: vi.fn(async ({ data }: { data: Partial<Demande> }) => Object.assign(etat.demande!, data)),
  }
  const tx = {
    $queryRaw: vi.fn(async () => {
      etat.journal.push("verrou")
      return []
    }),
    demandeRemboursement,
    paiement: {
      findFirst: vi.fn(async () =>
        etat.paymentIntentId ? { stripePaymentIntentId: etat.paymentIntentId } : null,
      ),
    },
    inscriptionEleve: {
      update: vi.fn(async () => ({})),
      count: vi.fn(async () => etat.inscriptionsActivesRestantes),
      findMany: vi.fn(async () => etat.autresInscriptions),
    },
    commande: { update: vi.fn(async () => ({})) },
  }
  return {
    prisma: {
      ...tx,
      $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => {
        etat.journal.push("transaction.debut")
        const r = await fn(tx)
        etat.journal.push("transaction.fin")
        return r
      }),
    },
    __tx: tx,
  }
})

const {
  approuverDemande,
  refuserDemande,
  marquerDemandeRemboursee,
  demandeIdDeMetadonnees,
} = await import("./remboursement-admin.serveur")
const { __refunds: refunds, __subscriptions: subscriptions } = (await import("@/lib/stripe")) as unknown as {
  __refunds: { create: ReturnType<typeof vi.fn> }
  __subscriptions: { cancel: ReturnType<typeof vi.fn> }
}
const { prisma } = await import("@/lib/db")
const { __tx: tx } = (await import("@/lib/db")) as unknown as {
  __tx: {
    inscriptionEleve: { update: ReturnType<typeof vi.fn> }
    commande: { update: ReturnType<typeof vi.fn> }
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  etat.demande = {
    demandeId: 7,
    commandeId: 3,
    inscriptionId: 11,
    montantCents: 8795,
    statut: "DEMANDEE",
    traiteLe: null,
    stripeRefundId: null,
  }
  etat.remboursable = true
  etat.paymentIntentId = "pi_1"
  etat.inscriptionsActivesRestantes = 0
  etat.modePaiement = "UNIQUE"
  etat.versements = []
  etat.autresInscriptions = []
  etat.journal = []
  etat.remboursementsExistants = []
})

describe("approuverDemande : annulation de versements (#146, RM-06)", () => {
  beforeEach(() => {
    etat.modePaiement = "VERSEMENTS_MENSUELS"
    etat.demande!.montantCents = 5000
    etat.versements = [
      { paiementId: 1, montantCents: 3833, dateEcheance: new Date("2027-01-01"), stripePaymentIntentId: "pi_1", stripeInvoiceId: null },
      { paiementId: 2, montantCents: 3833, dateEcheance: new Date("2027-02-01"), stripePaymentIntentId: null, stripeInvoiceId: "in_2" },
    ]
  })

  it("annule l'abonnement puis rembourse le montant réparti sur les versements payés", async () => {
    const r = await approuverDemande(7)
    expect(r.ok).toBe(true)
    expect(subscriptions.cancel).toHaveBeenCalledWith("sub_1", {}, { idempotencyKey: "annulation-demande-7" })
    expect(refunds.create).toHaveBeenNthCalledWith(
      1,
      { payment_intent: "pi_facture", amount: 3833, metadata: { annulationVersementsDemandeId: "7" } },
      { idempotencyKey: "remboursement-demande-7-2" },
    )
    expect(refunds.create).toHaveBeenNthCalledWith(
      2,
      { payment_intent: "pi_1", amount: 1167, metadata: { demandeId: "7" } },
      { idempotencyKey: "remboursement-demande-7-1" },
    )
    expect(etat.journal.indexOf("stripe.subscriptions.cancel")).toBeLessThan(
      etat.journal.indexOf("stripe.refunds.create"),
    )
    expect(etat.demande).toMatchObject({ statut: "APPROUVEE", stripeRefundId: "re_1" })
  })

  it("si Stripe échoue avant l'annulation de l'abonnement, la demande revient à DEMANDEE", async () => {
    subscriptions.cancel.mockRejectedValueOnce(Object.assign(new Error("panne"), { statusCode: 500 }))
    const r = await approuverDemande(7)
    expect(r.ok).toBe(false)
    expect(refunds.create).not.toHaveBeenCalled()
    expect(etat.demande).toMatchObject({ statut: "DEMANDEE", traiteLe: null })
  })

  it("remboursement en échec après l'annulation de l'abonnement : la demande reste APPROUVEE (à reprendre)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    refunds.create.mockRejectedValueOnce(Object.assign(new Error("panne"), { statusCode: 500 }))
    const r = await approuverDemande(7)
    expect(r.ok).toBe(false)
    expect(etat.demande).toMatchObject({ statut: "APPROUVEE", stripeRefundId: null })
    expect((await refuserDemande(7)).ok).toBe(false)
  })

  it("2e remboursement en échec après le 1er : demande APPROUVEE, reprise sans doublon grâce à refunds.list", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    refunds.create
      .mockResolvedValueOnce({ id: "re_a" })
      .mockRejectedValueOnce(Object.assign(new Error("panne"), { statusCode: 500 }))
    const r = await approuverDemande(7)
    expect(r.ok).toBe(false)
    expect(etat.demande).toMatchObject({ statut: "APPROUVEE", traiteLe: expect.any(Date), stripeRefundId: null })
    // Le 1er remboursement n'a pas de metadata.demandeId : le webhook l'ignore.
    expect(refunds.create.mock.calls[0][0].metadata).toEqual({ annulationVersementsDemandeId: "7" })

    // Reprise le lendemain : Stripe a oublié les clés d'idempotence, mais le 1er remboursement existe.
    etat.remboursementsExistants = [
      { id: "re_a", amount: 3833, status: "succeeded", paymentIntent: "pi_facture", metadata: { annulationVersementsDemandeId: "7" } },
    ]
    refunds.create.mockClear()
    subscriptions.cancel.mockClear()
    const r2 = await approuverDemande(7)
    expect(r2.ok).toBe(true)
    expect(subscriptions.cancel).not.toHaveBeenCalled()
    expect(refunds.create).toHaveBeenCalledTimes(1)
    expect(refunds.create).toHaveBeenCalledWith(
      { payment_intent: "pi_1", amount: 1167, metadata: { demandeId: "7" } },
      { idempotencyKey: "remboursement-demande-7-1" },
    )
    expect(etat.demande).toMatchObject({ statut: "APPROUVEE", stripeRefundId: "re_1" })
  })

  it("reprise avec un remboursement partiel existant : seul le reste est remboursé (clé suffixée)", async () => {
    etat.demande!.statut = "APPROUVEE"
    etat.remboursementsExistants = [
      { id: "re_p", amount: 1000, status: "succeeded", paymentIntent: "pi_facture", metadata: { annulationVersementsDemandeId: "7" } },
      { id: "re_x", amount: 500, status: "failed", paymentIntent: "pi_facture", metadata: { annulationVersementsDemandeId: "7" } },
    ]
    const r = await approuverDemande(7)
    expect(r.ok).toBe(true)
    expect(refunds.create.mock.calls[0][0].amount).toBe(2833)
    expect(refunds.create.mock.calls[0][1].idempotencyKey).toBe("remboursement-demande-7-2-reste-2833")
  })

  it("n'annule rien si la demande n'est plus approuvable", async () => {
    etat.remboursable = false
    const r = await approuverDemande(7)
    expect(r.ok).toBe(false)
    expect(subscriptions.cancel).not.toHaveBeenCalled()
    expect(refunds.create).not.toHaveBeenCalled()
  })

  it("refus : la demande passe REFUSEE sans toucher à l'abonnement ni aux versements", async () => {
    const r = await refuserDemande(7)
    expect(r.ok).toBe(true)
    expect(etat.demande!.statut).toBe("REFUSEE")
    expect(subscriptions.cancel).not.toHaveBeenCalled()
    expect(refunds.create).not.toHaveBeenCalled()
    expect(tx.inscriptionEleve.update).not.toHaveBeenCalled()
    expect(tx.commande.update).not.toHaveBeenCalled()
  })

  it("le webhook libère toutes les inscriptions de la commande", async () => {
    etat.demande!.statut = "APPROUVEE"
    etat.autresInscriptions = [{ inscriptionId: 12 }, { inscriptionId: 13 }]
    await prisma.$transaction((t) => marquerDemandeRemboursee(t as never, 7, "re_1"))
    expect(tx.inscriptionEleve.update).toHaveBeenCalledTimes(3)
  })
})

describe("approuverDemande (#77)", () => {
  it("approuve, rembourse le montant RM-07 sur le PaymentIntent et garde l'id du remboursement", async () => {
    const r = await approuverDemande(7)
    expect(r.ok).toBe(true)
    expect(refunds.create).toHaveBeenCalledWith(
      { payment_intent: "pi_1", amount: 8795, metadata: { demandeId: "7" } },
      { idempotencyKey: "remboursement-demande-7" },
    )
    expect(etat.demande).toMatchObject({ statut: "APPROUVEE", stripeRefundId: "re_1" })
    expect(etat.demande!.traiteLe).toBeInstanceOf(Date)
  })

  it("appelle Stripe après la fin de la transaction (aucun verrou pendant l'appel réseau)", async () => {
    await approuverDemande(7)
    expect(etat.journal.indexOf("stripe.refunds.create")).toBeGreaterThan(
      etat.journal.indexOf("transaction.fin"),
    )
    expect(etat.journal.indexOf("verrou")).toBeLessThan(etat.journal.indexOf("transaction.fin"))
  })

  it("une 2e approbation (double clic, 2 administrateurs) ne rembourse pas deux fois", async () => {
    await approuverDemande(7)
    const r = await approuverDemande(7)
    expect(r.ok).toBe(false)
    expect(refunds.create).toHaveBeenCalledTimes(1)
  })

  it("refuse d'approuver si l'inscription ou la commande n'est plus remboursable", async () => {
    etat.remboursable = false
    const r = await approuverDemande(7)
    expect(r.ok).toBe(false)
    expect(etat.demande!.statut).toBe("DEMANDEE")
    expect(refunds.create).not.toHaveBeenCalled()
  })

  it("remet la demande à DEMANDEE si Stripe échoue, pour réessayer", async () => {
    refunds.create.mockRejectedValueOnce(new Error("Stripe indisponible"))
    vi.spyOn(console, "error").mockImplementation(() => {})
    const r = await approuverDemande(7)
    expect(r.ok).toBe(false)
    expect(etat.demande).toMatchObject({ statut: "DEMANDEE", traiteLe: null, stripeRefundId: null })
  })

  it("refus de Stripe (4xx) : prévient que réessayer ne changera rien avant 24 h (clé d'idempotence)", async () => {
    refunds.create.mockRejectedValueOnce(Object.assign(new Error("Charge déjà remboursée"), { statusCode: 400 }))
    vi.spyOn(console, "error").mockImplementation(() => {})
    const r = await approuverDemande(7)
    expect(r).toEqual({ ok: false, message: expect.stringContaining("Réessayer ne changera rien avant 24 h") })
    expect(etat.demande!.statut).toBe("DEMANDEE")
  })

  it("panne de Stripe (5xx ou 429) : invite à réessayer plus tard", async () => {
    for (const statusCode of [500, 429]) {
      etat.demande!.statut = "DEMANDEE"
      refunds.create.mockRejectedValueOnce(Object.assign(new Error("Stripe"), { statusCode }))
      vi.spyOn(console, "error").mockImplementation(() => {})
      const r = await approuverDemande(7)
      expect(r.message).toMatch(/réessayez plus tard/)
    }
  })

  it("commande sans PaymentIntent : message à l'admin (pas d'exception), demande gardée DEMANDEE", async () => {
    etat.paymentIntentId = null
    const r = await approuverDemande(7)
    expect(r).toEqual({ ok: false, message: expect.stringContaining("Aucun paiement Stripe") })
    expect(etat.demande).toMatchObject({ statut: "DEMANDEE", traiteLe: null })
    expect(refunds.create).not.toHaveBeenCalled()
  })

  it("erreur de la base pendant la transaction : message à l'admin, pas d'exception", async () => {
    const { prisma } = (await import("@/lib/db")) as unknown as { prisma: { $transaction: ReturnType<typeof vi.fn> } }
    prisma.$transaction.mockRejectedValueOnce(new Error("Délai de transaction dépassé"))
    vi.spyOn(console, "error").mockImplementation(() => {})
    const r = await approuverDemande(7)
    expect(r).toEqual({ ok: false, message: expect.stringContaining("Rien n'a été modifié") })
    expect(refunds.create).not.toHaveBeenCalled()
  })

  it("demande inconnue : rien n'est remboursé", async () => {
    etat.demande = null
    const r = await approuverDemande(99)
    expect(r.ok).toBe(false)
    expect(refunds.create).not.toHaveBeenCalled()
  })
})

describe("refuserDemande (#77)", () => {
  it("passe la demande à REFUSEE sans appeler Stripe", async () => {
    const r = await refuserDemande(7)
    expect(r.ok).toBe(true)
    expect(etat.demande!.statut).toBe("REFUSEE")
    expect(refunds.create).not.toHaveBeenCalled()
  })

  it("ne refuse pas une demande déjà approuvée", async () => {
    etat.demande!.statut = "APPROUVEE"
    const r = await refuserDemande(7)
    expect(r.ok).toBe(false)
    expect(etat.demande!.statut).toBe("APPROUVEE")
  })
})

describe("marquerDemandeRemboursee (#78, webhook charge.refunded)", () => {
  it("demande et inscription REMBOURSEE (place libérée); commande REMBOURSEE si c'était la dernière", async () => {
    etat.demande!.statut = "APPROUVEE"
    const change = await marquerDemandeRemboursee(tx as never, 7, "re_1")
    expect(change).toBe(true)
    expect(etat.demande).toMatchObject({ statut: "REMBOURSEE", stripeRefundId: "re_1" })
    expect(tx.inscriptionEleve.update).toHaveBeenCalledWith({
      where: { inscriptionId: 11 },
      data: { statut: "REMBOURSEE" },
    })
    expect(tx.commande.update).toHaveBeenCalledWith({
      where: { commandeId: 3 },
      data: { statut: "REMBOURSEE" },
    })
  })

  it("garde la commande PAYEE si d'autres inscriptions sont encore actives", async () => {
    etat.inscriptionsActivesRestantes = 1
    await marquerDemandeRemboursee(tx as never, 7, "re_1")
    expect(tx.inscriptionEleve.update).toHaveBeenCalled()
    expect(tx.commande.update).not.toHaveBeenCalled()
  })

  it("déjà REMBOURSEE ou inconnue : aucun changement", async () => {
    etat.demande!.statut = "REMBOURSEE"
    expect(await marquerDemandeRemboursee(tx as never, 7, "re_1")).toBe(false)
    etat.demande = null
    expect(await marquerDemandeRemboursee(tx as never, 7, "re_1")).toBe(false)
    expect(tx.inscriptionEleve.update).not.toHaveBeenCalled()
  })
})

describe("demandeIdDeMetadonnees", () => {
  it("lit un id entier positif, sinon null (remboursement sans demande)", () => {
    expect(demandeIdDeMetadonnees({ demandeId: "7" })).toBe(7)
    expect(demandeIdDeMetadonnees({ commandeId: "3" })).toBeNull()
    expect(demandeIdDeMetadonnees({ demandeId: "abc" })).toBeNull()
    expect(demandeIdDeMetadonnees({ demandeId: "0" })).toBeNull()
    expect(demandeIdDeMetadonnees(null)).toBeNull()
  })
})
