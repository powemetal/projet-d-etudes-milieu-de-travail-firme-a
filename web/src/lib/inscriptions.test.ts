import { describe, expect, it } from "vitest"
import { filtreOccupeUnePlace } from "./inscriptions"

type Ligne = {
  statut: string
  commande: { statut: string; expireLe: Date | null }
}

// Évalue le filtre Prisma sur une ligne, pour vérifier quelles inscriptions comptent.
function compte(ligne: Ligne, maintenant: Date) {
  const { OR } = filtreOccupeUnePlace(maintenant) as {
    OR: { statut: string; commande?: { statut: string; expireLe: { gt: Date } } }[]
  }
  return OR.some(
    (c) =>
      c.statut === ligne.statut &&
      (!c.commande ||
        (c.commande.statut === ligne.commande.statut &&
          ligne.commande.expireLe !== null &&
          ligne.commande.expireLe > c.commande.expireLe.gt)),
  )
}

describe("filtreOccupeUnePlace (RM-01, #147)", () => {
  const maintenant = new Date("2027-01-10T12:00:00Z")
  const futur = new Date("2027-01-10T12:30:00Z")
  const passe = new Date("2027-01-10T11:00:00Z")

  it("inscription confirmée : compte", () => {
    expect(compte({ statut: "CONFIRMEE", commande: { statut: "PAYEE", expireLe: null } }, maintenant)).toBe(true)
  })
  it("réservation non expirée : compte", () => {
    expect(
      compte({ statut: "EN_ATTENTE_PAIEMENT", commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: futur } }, maintenant),
    ).toBe(true)
  })
  it("réservation expirée : ne compte pas", () => {
    expect(
      compte({ statut: "EN_ATTENTE_PAIEMENT", commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: passe } }, maintenant),
    ).toBe(false)
  })
  it("article dans un panier : ne compte pas", () => {
    expect(
      compte({ statut: "EN_ATTENTE_PAIEMENT", commande: { statut: "PANIER", expireLe: null } }, maintenant),
    ).toBe(false)
  })
})
