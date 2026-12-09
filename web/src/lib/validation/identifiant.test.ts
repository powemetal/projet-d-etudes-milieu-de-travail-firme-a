import { describe, expect, it } from "vitest"
import { lireIdentifiant } from "./identifiant"

describe("lireIdentifiant (#141)", () => {
  it.each([
    [1, 1],
    [42, 42],
    ["7", 7],
    [2_147_483_647, 2_147_483_647],
  ])("accepte %j", (valeur, attendu) => {
    expect(lireIdentifiant(valeur)).toBe(attendu)
  })

  it.each([0, -1, 2.5, "abc", "", null, undefined, 2_147_483_648, Number.NaN, {}])(
    "refuse %j",
    (valeur) => {
      expect(lireIdentifiant(valeur)).toBeNull()
    },
  )
})
