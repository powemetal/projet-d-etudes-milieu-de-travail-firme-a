import { prisma } from "@/lib/db"

export type CommandeReserveeDetail = {
  commandeId: number
  numero: string
  expireLe: Date
  rabaisCents: number
  totalCents: number
  inscriptions: {
    inscriptionId: number
    nomCoursSnapshot: string
    eleve: { prenom: string; nom: string }
  }[]
}

// Commande réservée (EN_ATTENTE_PAIEMENT, non expirée) du compte connecté, avec
// ses inscriptions. null si elle n'existe pas, a expiré ou appartient à un autre
// compte. Le compteId doit provenir d'obtenirCompteCourant(), jamais du navigateur.
export async function lireCommandeReservee(
  compteId: number,
  commandeId: number,
): Promise<CommandeReserveeDetail | null> {
  return prisma.commande.findFirst({
    where: {
      commandeId,
      compteId,
      statut: "EN_ATTENTE_PAIEMENT",
      expireLe: { gt: new Date() },
    },
    select: {
      commandeId: true,
      numero: true,
      expireLe: true,
      rabaisCents: true,
      totalCents: true,
      inscriptions: {
        orderBy: { inscriptionId: "asc" },
        select: {
          inscriptionId: true,
          nomCoursSnapshot: true,
          eleve: { select: { prenom: true, nom: true } },
        },
      },
    },
  })
}
