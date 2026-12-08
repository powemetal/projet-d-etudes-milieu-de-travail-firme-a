import { describe, expect, it } from "vitest"
import { schemaSalle, verifierCapaciteSalle } from "./salle"

describe("schemaSalle", () => {
  it("accepte une salle valide et convertit la capacité", () => {
    const r = schemaSalle.safeParse({ nom: "  Studio A ", capacite: "15" })
    expect(r.success && r.data).toEqual({ nom: "Studio A", capacite: 15 })
  })

  it.each(["0", "-3", "2.5", "abc", ""])("refuse la capacité %j", (capacite) => {
    expect(schemaSalle.safeParse({ nom: "A", capacite }).success).toBe(false)
  })

  it("refuse un nom vide", () => {
    expect(schemaSalle.safeParse({ nom: "   ", capacite: 10 }).success).toBe(false)
  })
})

// RM-01 (#140) : valeurs limites exactes autour du nombre d'inscriptions actives.
describe("verifierCapaciteSalle", () => {
  it("accepte une capacité égale aux inscriptions actives (10 pour 10)", () => {
    expect(verifierCapaciteSalle(10, 10)).toBeNull()
  })

  it("refuse une place de moins (9 pour 10), avec le message", () => {
    expect(verifierCapaciteSalle(9, 10)).toBe(
      "La capacité (9) est inférieure aux inscriptions actives d'un cours de cette salle (10).",
    )
  })

  it("accepte toute capacité valide si la salle n'a aucune inscription active", () => {
    expect(verifierCapaciteSalle(1, 0)).toBeNull()
  })
})
