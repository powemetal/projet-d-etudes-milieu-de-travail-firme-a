import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/stripe", () => ({ stripe: vi.fn() }))

import { construirePhases } from "./echeancier.serveur"

// #70 : phases de l'échéancier (le comportement réel est vérifié avec une
// horloge de test Stripe : scripts/test-versements-horloge.ts).
describe("construirePhases", () => {
  it("2 mois au premier montant, puis 1 mois ajusté au cent près", () => {
    expect(construirePhases(1_800_000_000, "price_1", "prod_1", [20_696, 20_696, 20_695])).toEqual([
      {
        items: [{ price: "price_1", quantity: 1 }],
        start_date: 1_800_000_000,
        duration: { interval: "month", interval_count: 2 },
      },
      {
        items: [
          {
            price_data: {
              currency: "cad",
              product: "prod_1",
              unit_amount: 20_695,
              recurring: { interval: "month" },
            },
            quantity: 1,
          },
        ],
        duration: { interval: "month", interval_count: 1 },
      },
    ])
  })

  it("une seule phase de 3 mois quand les versements sont égaux", () => {
    expect(construirePhases(1_800_000_000, "price_1", "prod_1", [20_000, 20_000, 20_000])).toEqual([
      {
        items: [{ price: "price_1", quantity: 1 }],
        start_date: 1_800_000_000,
        duration: { interval: "month", interval_count: 3 },
      },
    ])
  })
})
