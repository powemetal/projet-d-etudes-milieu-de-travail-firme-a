import type { StatutCommande, StatutInscription } from "@/generated/prisma/enums"

export type InscriptionPourPlaces = {
  statut: StatutInscription
  commandeStatut: StatutCommande
  commandeExpireLe: Date
}

export type DonneesPlaces = {
  capaciteCours: number
  capaciteSalle: number
  inscriptions: InscriptionPourPlaces[]
}

// RM-01 : la capacité effective est la plus petite entre le cours et la salle.
export function capaciteEffective(capaciteCours: number, capaciteSalle: number): number {
  return Math.min(capaciteCours, capaciteSalle)
}

// Une inscription occupe une place si elle est confirmée, ou en attente de
// paiement dans une commande passée à la caisse (EN_ATTENTE_PAIEMENT) qui n'a
// pas expiré (RM-02). Un article encore dans le panier ne réserve rien.
export function occupeUnePlace(
  inscription: InscriptionPourPlaces,
  maintenant: Date,
): boolean {
  if (inscription.statut === "CONFIRMEE") return true
  if (inscription.statut === "EN_ATTENTE_PAIEMENT") {
    return (
      inscription.commandeStatut === "EN_ATTENTE_PAIEMENT" &&
      inscription.commandeExpireLe.getTime() > maintenant.getTime()
    )
  }
  return false
}

// Calcul pur (sans base de données) ; jamais négatif.
export function calculerPlacesRestantes(
  { capaciteCours, capaciteSalle, inscriptions }: DonneesPlaces,
  maintenant: Date = new Date(),
): number {
  const occupees = inscriptions.filter((i) => occupeUnePlace(i, maintenant)).length
  return Math.max(0, capaciteEffective(capaciteCours, capaciteSalle) - occupees)
}
