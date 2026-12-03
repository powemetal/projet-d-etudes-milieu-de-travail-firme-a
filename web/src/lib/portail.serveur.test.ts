import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/stripe", () => ({ stripe: vi.fn() }))
vi.mock("@/lib/db", () => ({ prisma: {} }))

import { PARAMETRES_PORTAIL } from "./portail.serveur"

// #72, RM-06 : le portail permet de changer de carte, jamais d'annuler ou de
// modifier les versements (vérifié aussi sur Stripe en mode test).
describe("configuration du portail client", () => {
  it("permet de changer de carte et de consulter les factures", () => {
    expect(PARAMETRES_PORTAIL.features.payment_method_update?.enabled).toBe(true)
    expect(PARAMETRES_PORTAIL.features.invoice_history?.enabled).toBe(true)
  })

  it("interdit d'annuler ou de modifier l'abonnement (RM-06)", () => {
    expect(PARAMETRES_PORTAIL.features.subscription_cancel?.enabled).toBe(false)
    expect(PARAMETRES_PORTAIL.features.subscription_update?.enabled).toBe(false)
  })
})
