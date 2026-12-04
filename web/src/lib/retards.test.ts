import { describe, expect, it } from "vitest"
import { delaiDeGraceDepasse, joursDeRetard } from "./retards"

const echeance = new Date("2027-01-03T00:00:00Z")
const apres = (jours: number, heures = 0) =>
  new Date(echeance.getTime() + (jours * 24 + heures) * 60 * 60 * 1000)

describe("joursDeRetard", () => {
  it("compte les jours complets depuis l'échéance en échec", () => {
    expect(joursDeRetard(echeance, apres(0, 23))).toBe(0)
    expect(joursDeRetard(echeance, apres(3, 5))).toBe(3)
  })

  it("ne devient jamais négatif", () => {
    expect(joursDeRetard(echeance, apres(-2))).toBe(0)
  })
})

describe("delaiDeGraceDepasse (RM-05)", () => {
  it("garde la place pendant les 7 jours de grâce", () => {
    expect(delaiDeGraceDepasse(echeance, apres(6, 23))).toBe(false)
    expect(delaiDeGraceDepasse(echeance, apres(7))).toBe(false)
  })

  it("signale la commande en retard depuis plus de 7 jours", () => {
    expect(delaiDeGraceDepasse(echeance, apres(7, 1))).toBe(true)
    expect(delaiDeGraceDepasse(echeance, apres(12))).toBe(true)
  })
})
