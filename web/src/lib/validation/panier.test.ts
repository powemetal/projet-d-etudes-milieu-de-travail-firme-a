import { describe, expect, it } from "vitest"
import { schemaAjoutPanier, schemaRetraitPanier } from "./panier"

describe("schemaAjoutPanier", () => {
  it("accepte des identifiants entiers positifs (nombres ou chaînes)", () => {
    expect(schemaAjoutPanier.parse({ eleveId: "3", coursId: 7 })).toEqual({
      eleveId: 3,
      coursId: 7,
    })
  })

  it.each([
    { eleveId: 0, coursId: 1 },
    { eleveId: -1, coursId: 1 },
    { eleveId: 1.5, coursId: 1 },
    { eleveId: "abc", coursId: 1 },
    { eleveId: 1 },
  ])("refuse %o", (entree) => {
    expect(schemaAjoutPanier.safeParse(entree).success).toBe(false)
  })
})

describe("schemaRetraitPanier", () => {
  it("refuse un identifiant manquant", () => {
    expect(schemaRetraitPanier.safeParse({}).success).toBe(false)
  })
})
