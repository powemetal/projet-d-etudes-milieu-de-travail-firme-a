import { describe, expect, it } from "vitest"
import {
  DUREE_SESSION_STRIPE_S,
  MARGE_WEBHOOK_MS,
  calculerExpirations,
  construireLignesCheckout,
  construireLigneVersement,
} from "./checkout"

// Exemple du cahier § 3.2 : forfait fratrie, 2 enfants × 300,00 $.
const fratrie = {
  totalCents: 62087,
  tpsCents: 2700,
  tvqCents: 5387,
  inscriptions: [
    { nomCoursSnapshot: "Ballet", prixInscriptionCents: 30000, rabaisCents: 3000 },
    { nomCoursSnapshot: "Jazz", prixInscriptionCents: 30000, rabaisCents: 3000 },
  ],
}

describe("construireLignesCheckout", () => {
  it("facture chaque inscription après rabais, puis la TPS et la TVQ", () => {
    const lignes = construireLignesCheckout(fratrie)
    expect(lignes.map((l) => [l.price_data?.product_data?.name, l.price_data?.unit_amount])).toEqual([
      ["Ballet", 27000],
      ["Jazz", 27000],
      ["TPS (5 %)", 2700],
      ["TVQ (9,975 %)", 5387],
    ])
    expect(lignes.every((l) => l.quantity === 1 && l.price_data?.currency === "cad")).toBe(true)
  })

  it("mentionne le rabais fratrie seulement sur les lignes qui en ont un", () => {
    const sansRabais = construireLignesCheckout({
      totalCents: 22995,
      tpsCents: 1000,
      tvqCents: 1995,
      inscriptions: [{ nomCoursSnapshot: "Hip-hop", prixInscriptionCents: 20000, rabaisCents: 0 }],
    })
    expect(sansRabais[0].price_data?.product_data?.description).toBeUndefined()
    expect(construireLignesCheckout(fratrie)[0].price_data?.product_data?.description).toMatch(/10 %/)
  })

  it("refuse une commande dont les lignes ne donnent pas le total (RM-09)", () => {
    expect(() => construireLignesCheckout({ ...fratrie, totalCents: 62088 })).toThrow(/incohérents/)
  })
})

describe("calculerExpirations", () => {
  it("donne à Stripe au moins 30 minutes et garde la place un peu plus longtemps", () => {
    const maintenant = Date.UTC(2026, 11, 3, 15, 0, 0, 500)
    const { expiresAtStripe, expireLe } = calculerExpirations(maintenant)
    expect(expiresAtStripe * 1000 - maintenant).toBeGreaterThanOrEqual(30 * 60 * 1000)
    expect(expiresAtStripe).toBe(Math.floor(maintenant / 1000) + DUREE_SESSION_STRIPE_S)
    expect(expireLe.getTime()).toBe(expiresAtStripe * 1000 + MARGE_WEBHOOK_MS)
  })
})

describe("construireLigneVersement", () => {
  it("facture le premier versement chaque mois, taxes incluses", () => {
    const ligne = construireLigneVersement("CMD-2026-0042", [20_696, 20_696, 20_695])
    expect(ligne.quantity).toBe(1)
    expect(ligne.price_data).toMatchObject({
      currency: "cad",
      unit_amount: 20_696,
      recurring: { interval: "month" },
      product_data: {
        name: "Versement mensuel — Commande CMD-2026-0042",
        description: "3 versements, TPS et TVQ incluses",
      },
    })
  })
})
