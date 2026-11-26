import { describe, expect, it } from "vitest"
import { dollarsEnCents, schemaCours, verifierCapacite } from "./cours"

const valide = {
  nom: "Ballet débutant",
  discipline: "Ballet",
  description: "Initiation",
  image: "https://exemple.ca/ballet.jpg",
  jourSemaine: "MARDI",
  heureDebut: "18:30",
  dureeMinutes: "60",
  nombreCours: "10",
  capacite: "12",
  prix: "45,50",
  session: "AUTOMNE",
  annee: "2026",
  dateDebutSession: "2026-09-08",
  salleId: "1",
  professeurId: "2",
}

describe("dollarsEnCents", () => {
  it.each([
    ["45", 4500],
    ["45,5", 4550],
    ["45.50", 4550],
    ["0.07", 7],
  ])("%s -> %d", (saisie, cents) => {
    expect(dollarsEnCents(saisie)).toBe(cents)
  })

  it.each(["", "abc", "-5", "1.234", "1,2,3"])("refuse %j", (saisie) => {
    expect(dollarsEnCents(saisie)).toBeNull()
  })
})

describe("schemaCours", () => {
  it("accepte un cours valide et stocke le prix en cents", () => {
    const r = schemaCours.safeParse(valide)
    expect(r.success && r.data.prix).toBe(4550)
    expect(r.success && r.data.capacite).toBe(12)
  })

  it.each([
    ["capacite", "0"],
    ["capacite", "-1"],
    ["capacite", "2.5"],
    ["prix", "0"],
    ["prix", "gratuit"],
    ["heureDebut", "25:00"],
    ["jourSemaine", "FERIE"],
    ["image", "pas une url"],
    ["dateDebutSession", "2026-13-40"],
  ])("refuse %s = %j", (champ, valeur) => {
    expect(schemaCours.safeParse({ ...valide, [champ]: valeur }).success).toBe(false)
  })
})

describe("verifierCapacite (RM-01)", () => {
  it("accepte une capacité égale à celle de la salle", () => {
    expect(verifierCapacite(15, 15)).toBeNull()
  })

  it("refuse une capacité supérieure à la salle", () => {
    expect(verifierCapacite(16, 15)).toMatch(/dépasse/)
  })

  it("refuse une capacité sous les inscriptions actives", () => {
    expect(verifierCapacite(5, 15, 8)).toMatch(/inscriptions actives/)
    expect(verifierCapacite(8, 15, 8)).toBeNull()
  })
})
