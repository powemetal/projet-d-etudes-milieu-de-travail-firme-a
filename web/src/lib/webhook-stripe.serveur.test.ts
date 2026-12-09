import { beforeEach, describe, expect, it, vi } from "vitest"
import type Stripe from "stripe"

// #67 : traitement des webhooks Stripe, base et Stripe simulés.
type CommandeFictive = {
  commandeId: number
  statut: string
  totalCents: number
  inscriptions: { inscriptionId: number; eleveId: number; coursId: number }[]
}

type PaiementFictif = {
  paiementId: number
  montantCents: number
  statut: string
  stripeInvoiceId: string | null
}

const etat = vi.hoisted(() => ({
  evenementsRecus: new Set<string>(),
  commande: null as CommandeFictive | null,
  places: new Map<number, number>(),
  autreInscriptionActive: false,
  paiements: [] as PaiementFictif[],
  commandeParAbonnement: null as { commandeId: number } | null,
}))

vi.mock("@/lib/places.serveur", () => ({
  placesRestantesPourCours: vi.fn(async () => etat.places),
}))
vi.mock("@/lib/echeancier.serveur", () => ({
  convertirEnEcheancier: vi.fn(async () => "sub_sched_1"),
}))
vi.mock("@/lib/stripe", () => {
  const refunds = {
    create: vi.fn(async () => ({ id: "re_1" })),
    list: vi.fn(async () => ({ data: [] as unknown[] })),
  }
  const subscriptions = { cancel: vi.fn(async () => ({})) }
  const invoicePayments = {
    list: vi.fn(async () => ({ data: [{ payment: { payment_intent: "pi_facture_1" } }] })),
  }
  return {
    stripe: () => ({ refunds, subscriptions, invoicePayments }),
    __refunds: refunds,
    __subscriptions: subscriptions,
  }
})
// #78 : la logique de base du remboursement est testée dans remboursement-admin.serveur.test.ts.
vi.mock("@/lib/remboursement-admin.serveur", async (original) => ({
  ...(await original<typeof import("@/lib/remboursement-admin.serveur")>()),
  marquerDemandeRemboursee: vi.fn(async () => true),
}))
vi.mock("@/lib/db", () => {
  const tx = {
    $queryRaw: vi.fn(async () => []),
    evenementWebhook: {
      createMany: vi.fn(async ({ data }: { data: { id: string }[] }) => {
        if (etat.evenementsRecus.has(data[0].id)) return { count: 0 }
        etat.evenementsRecus.add(data[0].id)
        return { count: 1 }
      }),
    },
    commande: {
      findUnique: vi.fn(async ({ where }: { where: { stripeSubscriptionId?: string } }) =>
        where.stripeSubscriptionId
          ? etat.commandeParAbonnement
          : etat.commande
            ? { commandeId: etat.commande.commandeId }
            : null,
      ),
      updateMany: vi.fn(async ({ data }: { data: { statut: string } }) => {
        if (etat.commande) etat.commande.statut = data.statut
        return { count: 1 }
      }),
      findUniqueOrThrow: vi.fn(async () => etat.commande),
      update: vi.fn(async ({ data }: { data: { statut: string } }) => {
        if (etat.commande) etat.commande.statut = data.statut
      }),
    },
    inscriptionEleve: {
      updateMany: vi.fn(async () => ({ count: 1 })),
      findFirst: vi.fn(async () => (etat.autreInscriptionActive ? { inscriptionId: 99 } : null)),
    },
    paiement: {
      create: vi.fn(async () => ({})),
      createMany: vi.fn(async ({ data }: { data: Omit<PaiementFictif, "paiementId">[] }) => {
        data.forEach((p, i) =>
          etat.paiements.push({ paiementId: i + 1, ...p, stripeInvoiceId: p.stripeInvoiceId ?? null }),
        )
        return { count: data.length }
      }),
      findFirst: vi.fn(async ({ where }: { where: { stripeInvoiceId?: string | null } }) =>
        where.stripeInvoiceId
          ? (etat.paiements.find((p) => p.stripeInvoiceId === where.stripeInvoiceId) ?? null)
          : (etat.paiements.find((p) => p.statut !== "PAYE" && p.stripeInvoiceId === null) ?? null),
      ),
      update: vi.fn(
        async ({ where, data }: { where: { paiementId: number }; data: Partial<PaiementFictif> }) => {
          Object.assign(etat.paiements.find((p) => p.paiementId === where.paiementId)!, data)
        },
      ),
      count: vi.fn(async ({ where }: { where: { statut: string | { not: string } } }) =>
        etat.paiements.filter((p) =>
          typeof where.statut === "string" ? p.statut === where.statut : p.statut !== where.statut.not,
        ).length,
      ),
    },
  }
  return {
    prisma: { $transaction: vi.fn(async (f: (t: typeof tx) => unknown) => f(tx)) },
    __tx: tx,
  }
})

import * as db from "@/lib/db"
import { convertirEnEcheancier } from "@/lib/echeancier.serveur"
import * as stripeModule from "@/lib/stripe"
import { traiterEvenementStripe } from "./webhook-stripe.serveur"

type Simule = ReturnType<typeof vi.fn>
const tx = (db as unknown as {
  __tx: {
    commande: { update: Simule }
    inscriptionEleve: { updateMany: Simule }
    paiement: { create: Simule; update: Simule }
  }
}).__tx
const { __refunds: refunds, __subscriptions: subscriptions } = stripeModule as unknown as {
  __refunds: { create: Simule; list: Simule }
  __subscriptions: { cancel: Simule }
}

function evenement(
  id: string,
  type: string,
  session: Partial<Stripe.Checkout.Session> = {},
): Stripe.Event {
  return {
    id,
    type,
    data: {
      object: {
        id: "cs_test_1",
        mode: "payment",
        payment_status: "paid",
        payment_intent: "pi_1",
        amount_total: 62087,
        ...session,
      },
    },
  } as unknown as Stripe.Event
}

function commande(statut: string): CommandeFictive {
  return {
    commandeId: 7,
    statut,
    totalCents: 62087,
    inscriptions: [
      { inscriptionId: 1, eleveId: 1, coursId: 10 },
      { inscriptionId: 2, eleveId: 2, coursId: 10 },
    ],
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  etat.evenementsRecus.clear()
  etat.commande = commande("EN_ATTENTE_PAIEMENT")
  etat.places = new Map([[10, 5]])
  etat.autreInscriptionActive = false
  etat.paiements = []
  etat.commandeParAbonnement = null
})

describe("checkout.session.completed", () => {
  it("passe la commande à PAYEE, confirme les inscriptions et enregistre le paiement", async () => {
    expect(await traiterEvenementStripe(evenement("evt_1", "checkout.session.completed"))).toBe("traite")
    expect(etat.commande?.statut).toBe("PAYEE")
    expect(tx.inscriptionEleve.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { statut: "CONFIRMEE" } }),
    )
    expect(tx.paiement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        commandeId: 7,
        montantCents: 62087,
        statut: "PAYE",
        stripePaymentIntentId: "pi_1",
      }),
    })
  })

  it("ignore le même événement reçu deux fois (RM-12)", async () => {
    await traiterEvenementStripe(evenement("evt_1", "checkout.session.completed"))
    vi.clearAllMocks()
    expect(await traiterEvenementStripe(evenement("evt_1", "checkout.session.completed"))).toBe("doublon")
    expect(tx.commande.update).not.toHaveBeenCalled()
    expect(tx.paiement.create).not.toHaveBeenCalled()
  })

  it("ne touche pas une commande déjà payée", async () => {
    etat.commande = commande("PAYEE")
    expect(await traiterEvenementStripe(evenement("evt_2", "checkout.session.completed"))).toBe("ignore")
    expect(tx.paiement.create).not.toHaveBeenCalled()
  })

  it("ignore une session inconnue", async () => {
    etat.commande = null
    expect(await traiterEvenementStripe(evenement("evt_3", "checkout.session.completed"))).toBe("ignore")
  })

  it("ignore une session non payée ou d'un autre mode", async () => {
    expect(
      await traiterEvenementStripe(
        evenement("evt_4", "checkout.session.completed", { payment_status: "unpaid" }),
      ),
    ).toBe("ignore")
    expect(
      await traiterEvenementStripe(evenement("evt_5", "checkout.session.completed", { mode: "setup" })),
    ).toBe("ignore")
    expect(etat.commande?.statut).toBe("EN_ATTENTE_PAIEMENT")
  })

  it("confirme un paiement arrivé après l'expiration locale si les places sont libres", async () => {
    etat.commande = commande("ANNULEE")
    expect(await traiterEvenementStripe(evenement("evt_6", "checkout.session.completed"))).toBe("traite")
    expect(etat.commande?.statut).toBe("PAYEE")
    expect(refunds.create).not.toHaveBeenCalled()
  })

  it("rembourse un paiement arrivé après l'expiration si les places sont prises (RM-01)", async () => {
    etat.commande = commande("ANNULEE")
    etat.places = new Map([[10, 1]])
    expect(await traiterEvenementStripe(evenement("evt_7", "checkout.session.completed"))).toBe("traite")
    expect(refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({ payment_intent: "pi_1" }),
      { idempotencyKey: "remboursement-tardif-pi_1" },
    )
    expect(etat.commande?.statut).toBe("REMBOURSEE")
    expect(tx.inscriptionEleve.updateMany).not.toHaveBeenCalled()
  })

  it("rembourse si l'élève a été inscrit au même cours entre-temps", async () => {
    etat.commande = commande("ANNULEE")
    etat.autreInscriptionActive = true
    await traiterEvenementStripe(evenement("evt_8", "checkout.session.completed"))
    expect(refunds.create).toHaveBeenCalled()
    expect(etat.commande?.statut).toBe("REMBOURSEE")
  })
})

describe("checkout.session.expired", () => {
  it("annule la commande en attente et ses inscriptions (RM-02)", async () => {
    expect(await traiterEvenementStripe(evenement("evt_9", "checkout.session.expired"))).toBe("traite")
    expect(etat.commande?.statut).toBe("ANNULEE")
    expect(tx.inscriptionEleve.updateMany).toHaveBeenCalledWith({
      where: { commandeId: 7, statut: "EN_ATTENTE_PAIEMENT" },
      data: { statut: "ANNULEE" },
    })
  })

  it("ne touche pas une commande déjà payée", async () => {
    etat.commande = commande("PAYEE")
    expect(await traiterEvenementStripe(evenement("evt_10", "checkout.session.expired"))).toBe("ignore")
    expect(etat.commande?.statut).toBe("PAYEE")
  })
})

it("ignore les autres types d'événements", async () => {
  expect(await traiterEvenementStripe(evenement("evt_11", "customer.created"))).toBe("ignore")
  expect(tx.commande.update).not.toHaveBeenCalled()
})

// #70 : 3 versements mensuels (abonnement Stripe).
const sessionVersements = {
  mode: "subscription",
  payment_intent: null,
  subscription: "sub_1",
  invoice: "in_1",
  amount_total: 20696,
} as const

function facture(
  id: string,
  montant: number,
  type = "invoice.paid",
  billing_reason = "subscription_cycle",
): Stripe.Event {
  return {
    id: `evt_${type}_${id}_${Math.random()}`,
    type,
    data: {
      object: {
        id,
        amount_paid: montant,
        billing_reason,
        parent: { subscription_details: { subscription: "sub_1" } },
      },
    },
  } as unknown as Stripe.Event
}

describe("versements mensuels", () => {
  it("premier versement : EN_COURS_VERSEMENTS, 3 paiements, échéancier Stripe", async () => {
    expect(
      await traiterEvenementStripe(evenement("evt_v1", "checkout.session.completed", sessionVersements)),
    ).toBe("traite")
    expect(etat.commande?.statut).toBe("EN_COURS_VERSEMENTS")
    expect(tx.commande.update).toHaveBeenCalledWith({
      where: { commandeId: 7 },
      data: { statut: "EN_COURS_VERSEMENTS", stripeSubscriptionId: "sub_1" },
    })
    expect(etat.paiements.map((p) => [p.montantCents, p.statut, p.stripeInvoiceId])).toEqual([
      [20696, "PAYE", "in_1"],
      [20696, "EN_ATTENTE", null],
      [20695, "EN_ATTENTE", null],
    ])
    expect(convertirEnEcheancier).toHaveBeenCalledWith("sub_1", [20696, 20696, 20695])
  })

  it("invoice.paid : versement suivant PAYE, commande PAYEE au 3e", async () => {
    await traiterEvenementStripe(evenement("evt_v1", "checkout.session.completed", sessionVersements))
    etat.commandeParAbonnement = { commandeId: 7 }

    // La facture du premier versement est déjà enregistrée par Checkout.
    expect(await traiterEvenementStripe(facture("in_1", 20696))).toBe("ignore")

    expect(await traiterEvenementStripe(facture("in_2", 20696))).toBe("traite")
    expect(etat.commande?.statut).toBe("EN_COURS_VERSEMENTS")
    expect(etat.paiements[1]).toMatchObject({ statut: "PAYE", stripeInvoiceId: "in_2" })

    expect(await traiterEvenementStripe(facture("in_3", 20695))).toBe("traite")
    expect(etat.paiements.every((p) => p.statut === "PAYE")).toBe(true)
    expect(etat.commande?.statut).toBe("PAYEE")
  })

  it("ignore la même facture reçue deux fois sous des événements différents", async () => {
    await traiterEvenementStripe(evenement("evt_v1", "checkout.session.completed", sessionVersements))
    etat.commandeParAbonnement = { commandeId: 7 }
    await traiterEvenementStripe(facture("in_2", 20696))
    expect(await traiterEvenementStripe(facture("in_2", 20696))).toBe("ignore")
    expect(etat.paiements.filter((p) => p.statut === "PAYE")).toHaveLength(2)
  })

  it("ignore une facture d'un abonnement inconnu (arrivée avant Checkout)", async () => {
    expect(await traiterEvenementStripe(facture("in_9", 20696))).toBe("ignore")
    expect(tx.paiement.update).not.toHaveBeenCalled()
  })

  it("arrête l'abonnement et rembourse un premier versement tardif sans places", async () => {
    etat.commande = commande("ANNULEE")
    etat.places = new Map([[10, 0]])
    await traiterEvenementStripe(evenement("evt_v2", "checkout.session.completed", sessionVersements))
    expect(subscriptions.cancel).toHaveBeenCalledWith("sub_1", {}, expect.anything())
    expect(refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({ payment_intent: "pi_facture_1" }),
      expect.anything(),
    )
    expect(etat.commande?.statut).toBe("REMBOURSEE")
    expect(convertirEnEcheancier).not.toHaveBeenCalled()
  })
})

// #71, RM-05 : échec d'un versement mensuel.
describe("échec d'un versement", () => {
  async function enVersements() {
    await traiterEvenementStripe(evenement("evt_v1", "checkout.session.completed", sessionVersements))
    etat.commandeParAbonnement = { commandeId: 7 }
  }
  const echec = (id: string, raison?: string) =>
    facture(id, 0, "invoice.payment_failed", raison)

  it("passe le versement à ECHOUE et la commande à EN_RETARD, inscriptions gardées", async () => {
    await enVersements()
    vi.mocked(tx.inscriptionEleve.updateMany).mockClear()
    expect(await traiterEvenementStripe(echec("in_2"))).toBe("traite")
    expect(etat.paiements[1]).toMatchObject({ statut: "ECHOUE", stripeInvoiceId: "in_2" })
    expect(etat.commande?.statut).toBe("EN_RETARD")
    expect(tx.inscriptionEleve.updateMany).not.toHaveBeenCalled()
  })

  it("ignore les nouvelles tentatives qui échouent encore", async () => {
    await enVersements()
    await traiterEvenementStripe(echec("in_2"))
    expect(await traiterEvenementStripe(echec("in_2"))).toBe("ignore")
    expect(etat.paiements.filter((p) => p.statut === "ECHOUE")).toHaveLength(1)
  })

  it("la régularisation de la même facture remet la commande EN_COURS_VERSEMENTS", async () => {
    await enVersements()
    await traiterEvenementStripe(echec("in_2"))
    expect(await traiterEvenementStripe(facture("in_2", 20696))).toBe("traite")
    expect(etat.paiements[1]).toMatchObject({ statut: "PAYE", stripeInvoiceId: "in_2" })
    expect(etat.paiements[2]).toMatchObject({ statut: "EN_ATTENTE", stripeInvoiceId: null })
    expect(etat.commande?.statut).toBe("EN_COURS_VERSEMENTS")
  })

  it("ignore l'échec de la facture de Checkout (premier versement)", async () => {
    await enVersements()
    expect(await traiterEvenementStripe(echec("in_1", "subscription_create"))).toBe("ignore")
    expect(etat.commande?.statut).toBe("EN_COURS_VERSEMENTS")
  })

  it("ignore un abonnement inconnu", async () => {
    expect(await traiterEvenementStripe(echec("in_9"))).toBe("ignore")
  })
})

describe("charge.refunded (#78)", () => {
  function remboursementCharge(id: string): Stripe.Event {
    return { id, type: "charge.refunded", data: { object: { id: "ch_1" } } } as unknown as Stripe.Event
  }

  it("marque REMBOURSEE la demande liée au remboursement", async () => {
    const { marquerDemandeRemboursee } = await import("@/lib/remboursement-admin.serveur")
    refunds.list.mockResolvedValueOnce({
      data: [{ id: "re_9", status: "succeeded", metadata: { demandeId: "7" } }],
    })
    expect(await traiterEvenementStripe(remboursementCharge("evt_r1"))).toBe("traite")
    expect(refunds.list).toHaveBeenCalledWith({ charge: "ch_1", limit: 100 })
    expect(marquerDemandeRemboursee).toHaveBeenCalledWith(expect.anything(), 7, "re_9")
  })

  it("ignore un remboursement sans demande (paiement tardif) ou en échec", async () => {
    const { marquerDemandeRemboursee } = await import("@/lib/remboursement-admin.serveur")
    vi.mocked(marquerDemandeRemboursee).mockClear()
    refunds.list.mockResolvedValueOnce({
      data: [
        { id: "re_a", status: "succeeded", metadata: { commandeId: "3" } },
        { id: "re_b", status: "failed", metadata: { demandeId: "8" } },
      ],
    })
    expect(await traiterEvenementStripe(remboursementCharge("evt_r2"))).toBe("ignore")
    expect(marquerDemandeRemboursee).not.toHaveBeenCalled()
  })
})
