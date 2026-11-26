import type { StatutInscription } from "@/generated/prisma/client"

// Une inscription « active » occupe une place : ni annulée ni remboursée.
export const STATUTS_INSCRIPTION_ACTIVE: StatutInscription[] = [
  "EN_ATTENTE_PAIEMENT",
  "CONFIRMEE",
]

export function placesRestantes(capacite: number, inscriptionsActives: number) {
  return Math.max(0, capacite - inscriptionsActives)
}
