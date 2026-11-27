import { describe, expect, it } from "vitest"
import { libelleStatutInscription } from "./statut"

describe("libelleStatutInscription", () => {
  it("affiche « Confirmée » pour une inscription payée", () => {
    expect(libelleStatutInscription("CONFIRMEE", null)).toBe("Confirmée")
  })

  it("donne l'heure de fin de réservation (heure de Montréal)", () => {
    // 21 h 30 UTC = 16 h 30 à Montréal en novembre (UTC−5).
    expect(
      libelleStatutInscription("EN_ATTENTE_PAIEMENT", new Date("2026-11-27T21:30:00Z")),
    ).toBe("Réservée jusqu'à 16 h 30, paiement à venir")
  })

  it.each([
    ["ANNULEE", "Annulée"],
    ["REMBOURSEE", "Remboursée"],
  ] as const)("traduit le statut %s", (statut, libelle) => {
    expect(libelleStatutInscription(statut, null)).toBe(libelle)
  })

  it("reste lisible sans échéance", () => {
    expect(libelleStatutInscription("EN_ATTENTE_PAIEMENT", null)).toBe(
      "Réservée, paiement à venir",
    )
  })
})
