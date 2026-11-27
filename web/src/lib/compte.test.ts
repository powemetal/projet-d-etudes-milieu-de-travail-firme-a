import { describe, expect, it } from "vitest"
import { profilComplet, schemaProfil } from "./compte"

describe("schemaProfil", () => {
  it("accepte un profil valide et retire les espaces", () => {
    const r = schemaProfil.parse({ prenom: " Anne ", nom: "Aubé", telephone: "555-745-3549" })
    expect(r.prenom).toBe("Anne")
  })

  it("refuse un nom vide ou un téléphone invalide", () => {
    expect(schemaProfil.safeParse({ prenom: "A", nom: " ", telephone: "555-745-3549" }).success).toBe(false)
    expect(schemaProfil.safeParse({ prenom: "A", nom: "B", telephone: "abc" }).success).toBe(false)
  })
})

describe("profilComplet", () => {
  it("exige un téléphone", () => {
    expect(profilComplet({ prenom: "A", nom: "B", telephone: null })).toBe(false)
    expect(profilComplet({ prenom: "A", nom: "B", telephone: "555-745-3549" })).toBe(true)
  })
})
