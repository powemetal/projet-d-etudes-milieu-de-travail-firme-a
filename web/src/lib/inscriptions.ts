import type { Prisma } from "@/generated/prisma/client"

// Une inscription occupe une place si elle est confirmée, ou en attente de
// paiement dans une commande passée à la caisse et pas encore expirée (RM-02),
// comme `occupeUnePlace` (lib/places.ts). Un article encore dans le panier ne
// compte pas.
export function filtreOccupeUnePlace(maintenant: Date): Prisma.InscriptionEleveWhereInput {
  return {
    OR: [
      { statut: "CONFIRMEE" },
      {
        statut: "EN_ATTENTE_PAIEMENT",
        commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: { gt: maintenant } },
      },
    ],
  }
}
