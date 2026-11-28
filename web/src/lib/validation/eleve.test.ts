import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  schemaCreationEleve,
  schemaCreationTitulaire,
  schemaEleve,
  schemaModificationTitulaire,
} from "./eleve"

const valide = { prenom: "  Annabelle ", nom: " Aubé ", dateNaissance: "2018-06-06" }

function erreursDe(r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return (r.error?.issues ?? []).map((i) => [i.path.join("."), i.message])
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2026-11-27T12:00:00Z"))
})

afterEach(() => {
  vi.useRealTimers()
})

describe("schemaEleve", () => {
  it("accepte un élève valide, retire les espaces et convertit la date", () => {
    const r = schemaEleve.safeParse(valide)
    expect(r.success && r.data).toEqual({
      prenom: "Annabelle",
      nom: "Aubé",
      dateNaissance: new Date("2018-06-06"),
    })
  })

  it("accepte une naissance aujourd'hui et le 1er janvier 1900", () => {
    expect(schemaEleve.safeParse({ ...valide, dateNaissance: "2026-11-27" }).success).toBe(true)
    expect(schemaEleve.safeParse({ ...valide, dateNaissance: "1900-01-01" }).success).toBe(true)
  })

  it.each(["prenom", "nom"])("refuse un %s vide ou absent", (champ) => {
    expect(schemaEleve.safeParse({ ...valide, [champ]: "   " }).success).toBe(false)
    expect(schemaEleve.safeParse({ ...valide, [champ]: undefined }).success).toBe(false)
  })

  it("refuse un prénom de plus de 100 caractères", () => {
    expect(schemaEleve.safeParse({ ...valide, prenom: "a".repeat(101) }).success).toBe(false)
    expect(schemaEleve.safeParse({ ...valide, prenom: "a".repeat(100) }).success).toBe(true)
  })

  it("refuse une date de naissance dans le futur", () => {
    const r = schemaEleve.safeParse({ ...valide, dateNaissance: "2026-11-28" })
    expect(erreursDe(r)).toEqual([
      ["dateNaissance", "La date de naissance ne peut pas être dans le futur."],
    ])
  })

  it("refuse une date antérieure à 1900", () => {
    expect(schemaEleve.safeParse({ ...valide, dateNaissance: "1899-12-31" }).success).toBe(false)
  })

  it.each(["", "2018-02-30", "2018-13-01", "06/06/2018", "abc"])(
    "refuse la date invalide %j",
    (dateNaissance) => {
      expect(schemaEleve.safeParse({ ...valide, dateNaissance }).success).toBe(false)
    },
  )
})

describe("schemaCreationEleve", () => {
  it("accepte la case de consentement cochée", () => {
    expect(schemaCreationEleve.safeParse({ ...valide, consentement: "on" }).success).toBe(true)
  })

  it.each([undefined, "", "off"])("refuse le consentement %j", (consentement) => {
    const r = schemaCreationEleve.safeParse({ ...valide, consentement })
    expect(erreursDe(r)).toEqual([
      ["consentement", "Vous devez consentir à la collecte de ces renseignements."],
    ])
  })
})

describe("schemaCreationTitulaire (US-17)", () => {
  it("accepte la date et le consentement, et ignore prénom et nom", () => {
    const r = schemaCreationTitulaire.safeParse({
      prenom: "Pirate",
      nom: "Forgé",
      dateNaissance: "1985-03-14",
      consentement: "on",
    })
    expect(r.success).toBe(true)
    expect(r.data).toEqual({ dateNaissance: new Date("1985-03-14"), consentement: "on" })
  })

  it("applique les mêmes règles de date et de consentement qu'un enfant", () => {
    expect(erreursDe(schemaCreationTitulaire.safeParse({ dateNaissance: "2027-01-01", consentement: "on" }))).toEqual([
      ["dateNaissance", "La date de naissance ne peut pas être dans le futur."],
    ])
    expect(erreursDe(schemaCreationTitulaire.safeParse({ dateNaissance: "1985-03-14" }))).toEqual([
      ["consentement", "Vous devez consentir à la collecte de ces renseignements."],
    ])
  })
})

describe("schemaModificationTitulaire (US-17)", () => {
  it("ne garde que la date de naissance", () => {
    const r = schemaModificationTitulaire.safeParse({ prenom: "Autre", dateNaissance: "1985-03-14" })
    expect(r.data).toEqual({ dateNaissance: new Date("1985-03-14") })
  })
})
