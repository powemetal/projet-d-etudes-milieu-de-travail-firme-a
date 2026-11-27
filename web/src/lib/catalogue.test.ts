import { describe, expect, it } from "vitest"
import {
  admissibleVersements,
  disciplineValide,
  formaterHeure,
  formaterPrix,
} from "./catalogue"

describe("catalogue", () => {
  it("formate un prix en cents en dollars", () => {
    expect(formaterPrix(8500).replace(/\s/g, " ")).toMatch(/^85,00\s?\$$/)
  })

  it("formate l'heure à partir de la partie UTC", () => {
    expect(formaterHeure(new Date("1970-01-01T18:30:00Z"))).toBe("18 h 30")
  })

  it("applique le seuil de 500 $ pour les versements", () => {
    expect(admissibleVersements(49999)).toBe(false)
    expect(admissibleVersements(50000)).toBe(true)
  })

  it("ignore une discipline inconnue", () => {
    expect(disciplineValide("Ballet", ["Ballet", "Hip-Hop"])).toBe("Ballet")
    expect(disciplineValide("Tango", ["Ballet"])).toBeNull()
    expect(disciplineValide(undefined, ["Ballet"])).toBeNull()
  })
})
