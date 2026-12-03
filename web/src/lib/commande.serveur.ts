import { prisma } from "@/lib/db"
import type { ModePaiement, StatutCommande, StatutPaiement } from "@/generated/prisma/enums"

// Le compteId doit toujours provenir d'obtenirCompteCourant(), jamais du
// navigateur : la commande d'un autre compte est introuvable.

export type CommandePayeeDetail = {
  numero: string
  statut: StatutCommande
  modePaiement: ModePaiement
  sousTotalCents: number
  rabaisCents: number
  tpsCents: number
  tvqCents: number
  totalCents: number
  inscriptions: {
    inscriptionId: number
    nomCoursSnapshot: string
    prixInscriptionCents: number
    eleve: { prenom: string; nom: string }
  }[]
  // Échéancier des versements mensuels (#70); un seul paiement sinon.
  paiements: { paiementId: number; montantCents: number; dateEcheance: Date; statut: StatutPaiement }[]
}

// Commande liée à une session Stripe Checkout (page /confirmation, #68).
// Montants figés à la caisse (RM-08), jamais recalculés ici.
export async function lireCommandeDeSession(
  compteId: number,
  sessionId: string,
): Promise<CommandePayeeDetail | null> {
  return prisma.commande.findFirst({
    where: { compteId, stripeCheckoutSessionId: sessionId },
    select: {
      numero: true,
      statut: true,
      modePaiement: true,
      sousTotalCents: true,
      rabaisCents: true,
      tpsCents: true,
      tvqCents: true,
      totalCents: true,
      inscriptions: {
        orderBy: { inscriptionId: "asc" },
        select: {
          inscriptionId: true,
          nomCoursSnapshot: true,
          prixInscriptionCents: true,
          eleve: { select: { prenom: true, nom: true } },
        },
      },
      paiements: {
        orderBy: { dateEcheance: "asc" },
        select: { paiementId: true, montantCents: true, dateEcheance: true, statut: true },
      },
    },
  })
}

export type CommandeEnAttente = { numero: string; expireLe: Date; totalCents: number }

// Commande réservée en attente de paiement (session Stripe créée, non
// expirée) : le panier propose de reprendre le paiement.
export async function lireCommandeEnAttente(compteId: number): Promise<CommandeEnAttente | null> {
  return prisma.commande.findFirst({
    where: {
      compteId,
      statut: "EN_ATTENTE_PAIEMENT",
      expireLe: { gt: new Date() },
      stripeCheckoutSessionId: { not: null },
    },
    orderBy: { commandeId: "desc" },
    select: { numero: true, expireLe: true, totalCents: true },
  })
}
