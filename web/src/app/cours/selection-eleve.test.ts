import { describe, expect, it } from "vitest"
import { choisirEleve, lienCatalogue } from "./selection-eleve"

const eleves = [
  { eleveId: 3, prenom: "Mégane" },
  { eleveId: 7, prenom: "Marie-Claude" },
]

describe("choisirEleve", () => {
  it("retient l'élève demandé s'il appartient au compte", () => {
    expect(choisirEleve(eleves, "7")?.prenom).toBe("Marie-Claude")
  })

  it.each([undefined, "", "abc", "99", "-3"])(
    "revient au premier élève pour la demande %j",
    (demande) => {
      expect(choisirEleve(eleves, demande)?.eleveId).toBe(3)
    },
  )

  it("prend la première valeur si le paramètre est répété", () => {
    expect(choisirEleve(eleves, ["7", "3"])?.eleveId).toBe(7)
  })

  it("retourne null sans élève", () => {
    expect(choisirEleve([], "3")).toBeNull()
  })
})

describe("lienCatalogue", () => {
  it("conserve la discipline et l'élève", () => {
    expect(lienCatalogue("Hip-Hop", 7)).toBe("/cours?discipline=Hip-Hop&eleve=7")
  })

  it("encode la discipline", () => {
    expect(lienCatalogue("Danse & jazz", null)).toBe("/cours?discipline=Danse+%26+jazz")
  })

  it("retourne /cours sans paramètre", () => {
    expect(lienCatalogue(null, null)).toBe("/cours")
  })
})

describe("choisirEleve et profil titulaire (US-17)", () => {
  // Le titulaire arrive en premier (listerElevesDuCompte).
  const profils = [
    { eleveId: 12, nomComplet: "Moi (Alice Aubé)" },
    { eleveId: 3, nomComplet: "Mégane Aubé" },
  ]

  it("sélectionne le titulaire désigné par ?eleve=", () => {
    expect(choisirEleve(profils, "12")?.nomComplet).toBe("Moi (Alice Aubé)")
  })

  it("sélectionne le titulaire par défaut, et un compte sans enfant est prêt", () => {
    expect(choisirEleve(profils, undefined)?.eleveId).toBe(12)
    expect(choisirEleve([profils[0]], "3")?.eleveId).toBe(12)
  })
})
