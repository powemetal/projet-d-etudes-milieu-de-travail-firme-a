import { beforeEach, describe, expect, it, vi } from "vitest"

const prismaMock = vi.hoisted(() => ({
  paiement: { findFirst: vi.fn() },
  commande: { findFirst: vi.fn() },
}))
const stripeMock = vi.hoisted(() => ({
  invoices: { retrieve: vi.fn() },
  paymentIntents: { retrieve: vi.fn() },
}))

vi.mock("@/lib/db", () => ({ prisma: prismaMock }))
vi.mock("@/lib/stripe", () => ({ stripe: () => stripeMock }))

import { adresseRecu, lireCommandeDeSession } from "./commande.serveur"

beforeEach(() => vi.clearAllMocks())

describe("adresseRecu (US-10)", () => {
  it("ne cherche que les paiements PAYE du compte connecté", async () => {
    prismaMock.paiement.findFirst.mockResolvedValue(null)
    expect(await adresseRecu(7, 12)).toBeNull()
    expect(prismaMock.paiement.findFirst.mock.calls[0][0].where).toEqual({
      paiementId: 12,
      statut: "PAYE",
      commande: { compteId: 7 },
    })
    expect(stripeMock.invoices.retrieve).not.toHaveBeenCalled()
  })

  it("renvoie la facture hébergée d'un versement", async () => {
    prismaMock.paiement.findFirst.mockResolvedValue({ stripeInvoiceId: "in_1", stripePaymentIntentId: null })
    stripeMock.invoices.retrieve.mockResolvedValue({ hosted_invoice_url: "https://stripe.test/facture" })
    expect(await adresseRecu(7, 12)).toBe("https://stripe.test/facture")
  })

  it("renvoie le reçu de la carte d'un paiement unique", async () => {
    prismaMock.paiement.findFirst.mockResolvedValue({ stripeInvoiceId: null, stripePaymentIntentId: "pi_1" })
    stripeMock.paymentIntents.retrieve.mockResolvedValue({
      latest_charge: { receipt_url: "https://stripe.test/recu" },
    })
    expect(await adresseRecu(7, 12)).toBe("https://stripe.test/recu")
  })

  it("renvoie null sans trace Stripe", async () => {
    prismaMock.paiement.findFirst.mockResolvedValue({ stripeInvoiceId: null, stripePaymentIntentId: null })
    expect(await adresseRecu(7, 12)).toBeNull()
  })
})

describe("lireCommandeDeSession (US-10)", () => {
  it("indique le reçu disponible sans exposer les identifiants Stripe", async () => {
    prismaMock.commande.findFirst.mockResolvedValue({
      numero: "C-1",
      paiements: [
        { paiementId: 1, statut: "PAYE", stripePaymentIntentId: "pi_1", stripeInvoiceId: null },
        { paiementId: 2, statut: "EN_ATTENTE", stripePaymentIntentId: null, stripeInvoiceId: null },
        { paiementId: 3, statut: "EN_ATTENTE", stripePaymentIntentId: null, stripeInvoiceId: "in_3" },
      ],
    })
    const commande = await lireCommandeDeSession(7, "cs_test_1")
    expect(commande?.paiements.map((p) => p.recuDisponible)).toEqual([true, false, false])
    expect(commande?.paiements[0]).not.toHaveProperty("stripePaymentIntentId")
  })

  it("renvoie null si la commande n'appartient pas au compte", async () => {
    prismaMock.commande.findFirst.mockResolvedValue(null)
    expect(await lireCommandeDeSession(7, "cs_test_1")).toBeNull()
  })
})
