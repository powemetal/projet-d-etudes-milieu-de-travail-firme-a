import { prisma } from "@/lib/db"
import type { ModePaiement, StatutCommande, StatutPaiement } from "@/generated/prisma/enums"
import { STATUTS_COMMANDE_HISTORIQUE } from "@/lib/statut-commande"
import { stripe } from "@/lib/stripe"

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
  paiements: {
    paiementId: number
    montantCents: number
    dateEcheance: Date
    statut: StatutPaiement
    recuDisponible: boolean
  }[]
}

// Commande liée à une session Stripe Checkout (page /confirmation, #68).
// Montants figés à la caisse (RM-08), jamais recalculés ici.
export async function lireCommandeDeSession(
  compteId: number,
  sessionId: string,
): Promise<CommandePayeeDetail | null> {
  const commande = await prisma.commande.findFirst({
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
        select: {
          paiementId: true,
          montantCents: true,
          dateEcheance: true,
          statut: true,
          stripePaymentIntentId: true,
          stripeInvoiceId: true,
        },
      },
    },
  })
  if (!commande) return null
  return { ...commande, paiements: commande.paiements.map(avecRecuDisponible) }
}

// Un reçu n'existe que pour un paiement encaissé qui a une trace chez Stripe.
// Les identifiants Stripe ne sortent pas de ce module.
function avecRecuDisponible<
  P extends { statut: StatutPaiement; stripePaymentIntentId: string | null; stripeInvoiceId: string | null },
>({ stripePaymentIntentId, stripeInvoiceId, ...p }: P) {
  return { ...p, recuDisponible: p.statut === "PAYE" && Boolean(stripePaymentIntentId || stripeInvoiceId) }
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

export type CommandeHistorique = CommandePayeeDetail & {
  commandeId: number
  creeLe: Date
}

// #74 « Mes commandes » : commandes payées ou en paiement du compte, de la plus
// récente à la plus ancienne. Montants figés (RM-08).
export async function listerCommandesDuCompte(compteId: number): Promise<CommandeHistorique[]> {
  const commandes = await prisma.commande.findMany({
    where: { compteId, statut: { in: STATUTS_COMMANDE_HISTORIQUE } },
    orderBy: { creeLe: "desc" },
    select: {
      commandeId: true,
      numero: true,
      creeLe: true,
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
        select: {
          paiementId: true,
          montantCents: true,
          dateEcheance: true,
          statut: true,
          stripePaymentIntentId: true,
          stripeInvoiceId: true,
        },
      },
    },
  })
  return commandes.map((c) => ({
    ...c,
    paiements: c.paiements.map(avecRecuDisponible),
  }))
}

// Adresse du reçu Stripe d'un paiement du compte : reçu de la carte (paiement
// unique) ou facture hébergée par Stripe (versement). null si le paiement
// n'appartient pas au compte ou n'a pas de reçu.
export async function adresseRecu(compteId: number, paiementId: number): Promise<string | null> {
  const paiement = await prisma.paiement.findFirst({
    where: { paiementId, statut: "PAYE", commande: { compteId } },
    select: { stripePaymentIntentId: true, stripeInvoiceId: true },
  })
  if (!paiement) return null
  if (paiement.stripeInvoiceId) {
    const facture = await stripe().invoices.retrieve(paiement.stripeInvoiceId)
    return facture.hosted_invoice_url ?? null
  }
  if (paiement.stripePaymentIntentId) {
    const intention = await stripe().paymentIntents.retrieve(paiement.stripePaymentIntentId, {
      expand: ["latest_charge"],
    })
    const charge = intention.latest_charge
    return typeof charge === "object" && charge ? (charge.receipt_url ?? null) : null
  }
  return null
}
