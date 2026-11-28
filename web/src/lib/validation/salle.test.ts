import { describe, expect, it } from "vitest"
import { schemaSalle } from "./salle"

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
