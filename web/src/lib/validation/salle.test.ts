import { describe, expect, it } from "vitest"
import { schemaSalle, verifierCapaciteSalle } from "./salle"

describe("schemaSalle", () => {
  it("accepte une salle valide et convertit la capacité", () => {
    const r = schemaSalle.safeParse({ nom: "  Studio A ", capacite: "15" })
    expect(r.success && r.data).toEqual({ nom: "Studio A", capacite: 15 })
  })

  it.each(["0", "-3", "2.5", "abc", ""])("refuse la capacité %j", (capacite) => {
    expect(schemaSalle.safeParse({ nom: "A", capacite }).success).toBe(false)
  })

  it("refuse un nom vide", () => {
    expect(schemaSalle.safeParse({ nom: "   ", capacite: 10 }).success).toBe(false)
  })
})

// RM-01 (#140) : valeurs limites exactes autour du nombre d'inscriptions actives.
describe("verifierCapaciteSalle", () => {
  const jazz = { libelle: "Jazz • Lundi 18h00", confirmees: 3, enAttente: 2 }

  it("accepte une capacité égale aux inscriptions actives (5 pour 5)", () => {
    expect(verifierCapaciteSalle(5, jazz)).toBeNull()
  })

  it("refuse une place de moins (4 pour 5) et nomme le cours, payées et en attente séparées", () => {
    expect(verifierCapaciteSalle(4, jazz)).toBe(
      "La capacité (4) est inférieure aux inscriptions du cours Jazz • Lundi 18h00 (5 : 3 payées, 2 en attente de paiement, réservées 30 minutes).",
    )
  })

  it("au singulier, et sans la partie vide", () => {
    expect(verifierCapaciteSalle(0, { ...jazz, confirmees: 1, enAttente: 0 })).toBe(
      "La capacité (0) est inférieure aux inscriptions du cours Jazz • Lundi 18h00 (1 : 1 payée).",
    )
    expect(verifierCapaciteSalle(0, { ...jazz, confirmees: 0, enAttente: 1 })).toBe(
      "La capacité (0) est inférieure aux inscriptions du cours Jazz • Lundi 18h00 (1 : 1 en attente de paiement, réservée 30 minutes).",
    )
  })

  it("accepte toute capacité valide si la salle n'a aucune inscription active", () => {
    expect(verifierCapaciteSalle(1, null)).toBeNull()
  })
})
