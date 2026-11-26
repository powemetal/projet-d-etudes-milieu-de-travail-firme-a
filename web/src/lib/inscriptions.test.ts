import { describe, expect, it } from "vitest"
import { placesRestantes } from "./inscriptions"

describe("placesRestantes", () => {
  it("soustrait les inscriptions actives de la capacité", () => {
    expect(placesRestantes(12, 5)).toBe(7)
  })

  it("ne descend jamais sous zéro", () => {
    expect(placesRestantes(10, 12)).toBe(0)
  })
})
