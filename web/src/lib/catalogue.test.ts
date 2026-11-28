import { describe, expect, it } from "vitest"
import {
  IMAGE_COURS_DEFAUT,
  imageCours,
  admissibleVersements,
  disciplineValide,
  formaterHeure,
  formaterHeureCourte,
  formaterMontant,
  formaterPrix,
  formaterPrixCourt,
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

  it("formate l'heure courte des cards", () => {
    expect(formaterHeureCourte(new Date("1970-01-01T19:00:00Z"))).toBe("19h00")
    expect(formaterHeureCourte(new Date("1970-01-01T08:05:00Z"))).toBe("8h05")
  })

  it("formate le prix court des cards", () => {
    expect(formaterPrixCourt(12000)).toBe("120$")
    expect(formaterPrixCourt(12050)).toBe("120,50$")
    expect(formaterPrixCourt(8505)).toBe("85,05$")
  })

  it("formate un montant du panier avec ses cents", () => {
    expect(formaterMontant(8500)).toBe("85,00$")
    expect(formaterMontant(923)).toBe("9,23$")
    expect(formaterMontant(-2050)).toBe("-20,50$")
  })
})

describe("imageCours", () => {
  it("garde l'image du cours si elle est renseignée", () => {
    expect(imageCours("/images/cours/card-jazz.jpg")).toBe("/images/cours/card-jazz.jpg")
  })

  it("utilise l'image par défaut si le champ est vide ou absent", () => {
    expect(imageCours("")).toBe(IMAGE_COURS_DEFAUT)
    expect(imageCours("   ")).toBe(IMAGE_COURS_DEFAUT)
    expect(imageCours(null)).toBe(IMAGE_COURS_DEFAUT)
  })
})
