import type { StatutInscription } from "@/generated/prisma/enums"
import { formaterHeureLocale } from "@/app/panier/confirmation/heure"

// Libellé du statut d'une inscription, affiché sur la carte de l'enfant.
// La carte ne reçoit que les inscriptions actives (RM-01) : confirmées, ou
// réservées en attente de paiement avec une échéance (RM-02).
export function libelleStatutInscription(
  statut: StatutInscription,
  expireLe: Date | null,
): string {
  switch (statut) {
    case "CONFIRMEE":
      return "Confirmée"
    case "EN_ATTENTE_PAIEMENT":
      return expireLe
        ? `Réservée jusqu'à ${formaterHeureLocale(expireLe)}, paiement à venir`
        : "Réservée, paiement à venir"
    case "ANNULEE":
      return "Annulée"
    case "REMBOURSEE":
      return "Remboursée"
  }
}
