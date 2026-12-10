import { beforeEach, describe, expect, it, vi } from "vitest"

const prismaMock = vi.hoisted(() => ({
  compteUtilisateur: { findUniqueOrThrow: vi.fn(), updateMany: vi.fn() },
  commande: { findFirstOrThrow: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
}))
const stripeMock = vi.hoisted(() => ({
  customers: { create: vi.fn(), retrieve: vi.fn() },
  checkout: { sessions: { create: vi.fn(), expire: vi.fn(), retrieve: vi.fn() } },
}))

vi.mock("@/lib/db", () => ({ prisma: prismaMock }))
vi.mock("@/lib/stripe", () => ({ stripe: () => stripeMock }))

import { adresseReprisePaiement, creerSessionPaiement } from "./paiement.serveur"

const compte = { compteId: 7, email: "parent@exemple.test" }

function commande(modePaiement: "UNIQUE" | "VERSEMENTS_MENSUELS", totalCents: number) {
  return {
    numero: "CMD-1",
    modePaiement,
    totalCents,
    tpsCents: 0,
    tvqCents: 0,
    inscriptions: [{ nomCoursSnapshot: "Ballet", prixInscriptionCents: totalCents, rabaisCents: 0 }],
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  stripeMock.customers.retrieve.mockResolvedValue({ id: "cus_1" })
  prismaMock.compteUtilisateur.findUniqueOrThrow.mockResolvedValue({ stripeCustomerId: "cus_1" })
  prismaMock.commande.updateMany.mockResolvedValue({ count: 1 })
  stripeMock.checkout.sessions.create.mockResolvedValue({ id: "cs_1", url: "https://stripe.test/cs_1" })
})

// US2 (#24), critères 2 et 4 : retour au panier après un refus, versements selon le mode.
describe("creerSessionPaiement", () => {
  it("renvoie le parent au panier (paiement=annule) quand le paiement n'aboutit pas", async () => {
    prismaMock.commande.findFirstOrThrow.mockResolvedValue(commande("UNIQUE", 30000))

    const url = await creerSessionPaiement(compte, 1, "https://studio.test")

    expect(url).toBe("https://stripe.test/cs_1")
    const params = stripeMock.checkout.sessions.create.mock.calls[0][0]
    expect(params).toMatchObject({
      mode: "payment",
      customer: "cus_1",
      locale: "fr-CA",
      allowed_payment_method_types: ["card"],
      cancel_url: "https://studio.test/panier?paiement=annule",
      payment_intent_data: { metadata: { commandeId: "1" } },
    })
    expect(params.success_url).toBe(
      "https://studio.test/confirmation?session_id={CHECKOUT_SESSION_ID}",
    )
  })

  it("ouvre une session d'abonnement pour le mode versements mensuels", async () => {
    prismaMock.commande.findFirstOrThrow.mockResolvedValue(commande("VERSEMENTS_MENSUELS", 62087))

    await creerSessionPaiement(compte, 2, "https://studio.test")

    const params = stripeMock.checkout.sessions.create.mock.calls[0][0]
    expect(params.mode).toBe("subscription")
    expect(params.subscription_data).toEqual({ metadata: { commandeId: "2" } })
    expect(params.payment_intent_data).toBeUndefined()
  })

  it("crée le client Stripe avec le seul courriel au premier paiement", async () => {
    prismaMock.compteUtilisateur.findUniqueOrThrow
      .mockResolvedValueOnce({ stripeCustomerId: null })
      .mockResolvedValueOnce({ stripeCustomerId: "cus_new" })
    stripeMock.customers.create.mockResolvedValue({ id: "cus_new" })
    prismaMock.commande.findFirstOrThrow.mockResolvedValue(commande("UNIQUE", 30000))

    await creerSessionPaiement(compte, 1, "https://studio.test")

    expect(stripeMock.customers.create).toHaveBeenCalledWith({
      email: "parent@exemple.test",
      metadata: { compteId: "7" },
    })
    expect(stripeMock.checkout.sessions.create.mock.calls[0][0].customer).toBe("cus_new")
  })

  it("expire la session Stripe si la commande a changé entre-temps", async () => {
    prismaMock.commande.findFirstOrThrow.mockResolvedValue(commande("UNIQUE", 30000))
    prismaMock.commande.updateMany.mockResolvedValue({ count: 0 })

    await expect(creerSessionPaiement(compte, 1, "https://studio.test")).rejects.toThrow()
    expect(stripeMock.checkout.sessions.expire).toHaveBeenCalledWith("cs_1")
  })
})

describe("adresseReprisePaiement", () => {
  it("rend l'adresse de la session encore ouverte (panier accessible après un refus)", async () => {
    prismaMock.commande.findFirst.mockResolvedValue({ stripeCheckoutSessionId: "cs_1" })
    stripeMock.checkout.sessions.retrieve.mockResolvedValue({ status: "open", url: "https://stripe.test/cs_1" })

    expect(await adresseReprisePaiement(7)).toBe("https://stripe.test/cs_1")
  })

  it("rend null si la session n'est plus ouverte ou s'il n'y a aucune commande en attente", async () => {
    prismaMock.commande.findFirst.mockResolvedValueOnce({ stripeCheckoutSessionId: "cs_1" })
    stripeMock.checkout.sessions.retrieve.mockResolvedValue({ status: "expired", url: null })
    expect(await adresseReprisePaiement(7)).toBeNull()

    prismaMock.commande.findFirst.mockResolvedValueOnce(null)
    expect(await adresseReprisePaiement(7)).toBeNull()
  })
})
