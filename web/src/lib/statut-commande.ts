import type { StatutCommande, StatutPaiement } from "@/generated/prisma/enums"

// Commandes affichées dans « Mes commandes » (#74) : celles qui ont donné lieu à
// un paiement. Le panier, les réservations en cours et les commandes annulées
// sans paiement n'y figurent pas.
export const STATUTS_COMMANDE_HISTORIQUE: StatutCommande[] = [
  "PAYEE",
  "EN_COURS_VERSEMENTS",
  "EN_RETARD",
  "REMBOURSEE",
]

export function libelleStatutCommande(statut: StatutCommande): string {
  switch (statut) {
    case "PANIER":
      return "Panier"
    case "EN_ATTENTE_PAIEMENT":
      return "En attente de paiement"
    case "PAYEE":
      return "Payée"
    case "EN_COURS_VERSEMENTS":
      return "Versements en cours"
    case "EN_RETARD":
      return "Paiement en retard"
    case "ANNULEE":
      return "Annulée"
    case "REMBOURSEE":
      return "Remboursée"
  }
}

export function libelleStatutPaiement(statut: StatutPaiement): string {
  switch (statut) {
    case "PAYE":
      return "Payé"
    case "EN_ATTENTE":
      return "À venir"
    case "ECHOUE":
      return "Refusé"
  }
}
