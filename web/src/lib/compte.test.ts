import { describe, expect, it } from "vitest"
import { profilComplet, schemaProfil } from "./compte"

const base = { prenom: "Anne", nom: "Aubé", telephone: "555-745-3549" }

describe("schemaProfil", () => {
  it("accepte un profil valide et retire les espaces", () => {
    const r = schemaProfil.parse({ ...base, prenom: " Anne " })
    expect(r.prenom).toBe("Anne")
  })

  it("refuse un nom vide ou un téléphone invalide", () => {
    expect(schemaProfil.safeParse({ ...base, nom: " " }).success).toBe(false)
    expect(schemaProfil.safeParse({ ...base, telephone: "abc" }).success).toBe(false)
  })
})

describe("schemaProfil — contact d'urgence (#108)", () => {
  it("accepte un contact vide et l'enregistre à null", () => {
    const r = schemaProfil.parse({
      ...base,
      contactUrgenceNom: "  ",
      contactUrgenceTelephone: "",
      contactUrgenceLien: null,
    })
    expect(r.contactUrgenceNom).toBeNull()
    expect(r.contactUrgenceTelephone).toBeNull()
    expect(r.contactUrgenceLien).toBeNull()
  })

  it("accepte un contact complet ou sans lien", () => {
    const r = schemaProfil.parse({
      ...base,
      contactUrgenceNom: " Paul Aubé ",
      contactUrgenceTelephone: "(514) 555-0101",
      contactUrgenceLien: "Conjoint",
    })
    expect(r.contactUrgenceNom).toBe("Paul Aubé")
    expect(
      schemaProfil.safeParse({ ...base, contactUrgenceNom: "Paul", contactUrgenceTelephone: "5145550101" })
        .success,
    ).toBe(true)
  })

  it("refuse un téléphone de contact invalide", () => {
    const r = schemaProfil.safeParse({ ...base, contactUrgenceNom: "Paul", contactUrgenceTelephone: "abc" })
    expect(r.success).toBe(false)
  })

  it("exige le nom et le téléphone dès qu'un champ est rempli", () => {
    const r = schemaProfil.safeParse({ ...base, contactUrgenceLien: "Grand-mère" })
    expect(r.success).toBe(false)
    if (!r.success) {
      const erreurs = r.error.flatten().fieldErrors
      expect(erreurs.contactUrgenceNom).toBeDefined()
      expect(erreurs.contactUrgenceTelephone).toBeDefined()
    }
  })

  it("refuse un nom ou un lien trop long", () => {
    const contact = { contactUrgenceNom: "Paul", contactUrgenceTelephone: "5145550101" }
    expect(schemaProfil.safeParse({ ...base, ...contact, contactUrgenceNom: "a".repeat(101) }).success).toBe(false)
    expect(schemaProfil.safeParse({ ...base, ...contact, contactUrgenceLien: "a".repeat(51) }).success).toBe(false)
  })
})

describe("profilComplet", () => {
  it("exige un téléphone", () => {
    expect(profilComplet({ prenom: "A", nom: "B", telephone: null })).toBe(false)
    expect(profilComplet({ prenom: "A", nom: "B", telephone: "555-745-3549" })).toBe(true)
  })

  it("n'exige pas de contact d'urgence", () => {
    expect(profilComplet(base)).toBe(true)
  })
})
