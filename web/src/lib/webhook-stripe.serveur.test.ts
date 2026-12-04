import { beforeEach, describe, expect, it, vi } from "vitest"
import type Stripe from "stripe"

// #67 : traitement des webhooks Stripe, base et Stripe simulés.
type CommandeFictive = {
  commandeId: number
  statut: string
  totalCents: number
  inscriptions: { inscriptionId: number; eleveId: number; coursId: number }[]
}

const etat = vi.hoisted(() => ({
  evenementsRecus: new Set<string>(),
  commande: null as CommandeFictive | null,
  places: new Map<number, number>(),
  autreInscriptionActive: false,
}))

vi.mock("@/lib/places.serveur", () => ({
  placesRestantesPourCours: vi.fn(async () => etat.places),
}))
vi.mock("@/lib/stripe", () => {
  const refunds = { create: vi.fn(async () => ({ id: "re_1" })) }
  return { stripe: () => ({ refunds }), __refunds: refunds }
})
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
      findUnique: vi.fn(async () => (etat.commande ? { commandeId: etat.commande.commandeId } : null)),
      findUniqueOrThrow: vi.fn(async () => etat.commande),
      update: vi.fn(async ({ data }: { data: { statut: string } }) => {
        if (etat.commande) etat.commande.statut = data.statut
      }),
    },
    inscriptionEleve: {
      updateMany: vi.fn(async () => ({ count: 1 })),
      findFirst: vi.fn(async () => (etat.autreInscriptionActive ? { inscriptionId: 99 } : null)),
    },
    paiement: { create: vi.fn(async () => ({})) },
  }
  return {
    prisma: { $transaction: vi.fn(async (f: (t: typeof tx) => unknown) => f(tx)) },
    __tx: tx,
  }
})

import * as db from "@/lib/db"
import * as stripeModule from "@/lib/stripe"
import { traiterEvenementStripe } from "./webhook-stripe.serveur"

type Simule = ReturnType<typeof vi.fn>
const tx = (db as unknown as {
  __tx: {
    commande: { update: Simule }
    inscriptionEleve: { updateMany: Simule }
    paiement: { create: Simule }
  }
}).__tx
const refunds = (stripeModule as unknown as { __refunds: { create: Simule } }).__refunds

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

  it("ignore une session non payée ou un abonnement (US-08 à venir)", async () => {
    expect(
      await traiterEvenementStripe(
        evenement("evt_4", "checkout.session.completed", { payment_status: "unpaid" }),
      ),
    ).toBe("ignore")
    expect(
      await traiterEvenementStripe(
        evenement("evt_5", "checkout.session.completed", { mode: "subscription" }),
      ),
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
