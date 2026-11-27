import { describe, expect, it } from "vitest"
import { calculerPlacesRestantes } from "./places"

const maintenant = new Date("2026-11-26T12:00:00Z")
const futur = new Date("2026-11-26T13:00:00Z")
const passe = new Date("2026-11-26T11:00:00Z")

describe("calculerPlacesRestantes", () => {
  it("retire les inscriptions confirmées de la capacité", () => {
    const places = calculerPlacesRestantes(
      {
        capaciteCours: 10,
        capaciteSalle: 20,
        inscriptions: [
          { statut: "CONFIRMEE", commandeStatut: "PAYEE", commandeExpireLe: passe },
          { statut: "CONFIRMEE", commandeStatut: "PAYEE", commandeExpireLe: futur },
        ],
      },
      maintenant,
    )
    expect(places).toBe(8)
  })

  it("utilise la capacité de la salle si elle est plus petite", () => {
    const places = calculerPlacesRestantes(
      { capaciteCours: 15, capaciteSalle: 8, inscriptions: [] },
      maintenant,
    )
    expect(places).toBe(8)
  })

  it("ignore les réservations en attente dont la commande est expirée", () => {
    const places = calculerPlacesRestantes(
      {
        capaciteCours: 5,
        capaciteSalle: 5,
        inscriptions: [
          { statut: "EN_ATTENTE_PAIEMENT", commandeStatut: "EN_ATTENTE_PAIEMENT", commandeExpireLe: passe },
          { statut: "EN_ATTENTE_PAIEMENT", commandeStatut: "EN_ATTENTE_PAIEMENT", commandeExpireLe: futur },
        ],
      },
      maintenant,
    )
    expect(places).toBe(4)
  })

  it("ignore les inscriptions annulées ou remboursées", () => {
    const places = calculerPlacesRestantes(
      {
        capaciteCours: 5,
        capaciteSalle: 5,
        inscriptions: [
          { statut: "ANNULEE", commandeStatut: "PAYEE", commandeExpireLe: futur },
          { statut: "REMBOURSEE", commandeStatut: "PAYEE", commandeExpireLe: futur },
        ],
      },
      maintenant,
    )
    expect(places).toBe(5)
  })

  it("ne retourne jamais un nombre négatif", () => {
    const places = calculerPlacesRestantes(
      {
        capaciteCours: 1,
        capaciteSalle: 1,
        inscriptions: [
          { statut: "CONFIRMEE", commandeStatut: "PAYEE", commandeExpireLe: futur },
          { statut: "CONFIRMEE", commandeStatut: "PAYEE", commandeExpireLe: futur },
        ],
      },
      maintenant,
    )
    expect(places).toBe(0)
  })

  it("ignore les articles encore dans le panier (non passés à la caisse)", () => {
    const places = calculerPlacesRestantes(
      {
        capaciteCours: 3,
        capaciteSalle: 3,
        inscriptions: [
          { statut: "EN_ATTENTE_PAIEMENT", commandeStatut: "PANIER", commandeExpireLe: futur },
          { statut: "EN_ATTENTE_PAIEMENT", commandeStatut: "EN_ATTENTE_PAIEMENT", commandeExpireLe: futur },
        ],
      },
      maintenant,
    )
    expect(places).toBe(2)
  })
})
