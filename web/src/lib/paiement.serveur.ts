import { prisma } from "@/lib/db"
import {
  calculerExpirations,
  construireLignesCheckout,
  construireLigneVersement,
} from "@/lib/checkout"
import { stripe } from "@/lib/stripe"
import { repartirVersements } from "@/lib/versements"
import type Stripe from "stripe"

// Client Stripe du compte (stripeCustomerId), créé au premier paiement. Seul le
// courriel est transmis (Loi 25). Si deux paiements se croisent, le premier
// identifiant enregistré est conservé.
// #150 : un identifiant enregistré peut ne plus être utilisable : client créé en
// mode test alors que la clé est maintenant sk_live_ (#143), ou client supprimé
// dans le tableau de bord Stripe. Il est alors remplacé par un nouveau client du
// mode courant, sinon Checkout échouerait (« No such customer »).
export async function obtenirClientStripe(compte: {
  compteId: number
  email: string
}): Promise<string> {
  const existant = await prisma.compteUtilisateur.findUniqueOrThrow({
    where: { compteId: compte.compteId },
    select: { stripeCustomerId: true },
  })
  if (existant.stripeCustomerId && (await clientStripeUtilisable(existant.stripeCustomerId))) {
    return existant.stripeCustomerId
  }

  const client = await stripe().customers.create({
    email: compte.email,
    metadata: { compteId: String(compte.compteId) },
  })
  // Remplace seulement la valeur lue (null, ou l'identifiant inutilisable) : si
  // un autre paiement a déjà enregistré un client entre-temps, il est gardé.
  await prisma.compteUtilisateur.updateMany({
    where: { compteId: compte.compteId, stripeCustomerId: existant.stripeCustomerId },
    data: { stripeCustomerId: client.id },
  })
  const enregistre = await prisma.compteUtilisateur.findUniqueOrThrow({
    where: { compteId: compte.compteId },
    select: { stripeCustomerId: true },
  })
  return enregistre.stripeCustomerId ?? client.id
}

// #150 : le client existe-t-il dans le mode de la clé courante ? Introuvable
// (resource_missing, p. ex. client du mode test lu avec sk_live_) ou supprimé :
// non. Toute autre erreur (panne, clé invalide) remonte sans rien modifier.
async function clientStripeUtilisable(customerId: string): Promise<boolean> {
  try {
    const client = await stripe().customers.retrieve(customerId)
    return !client.deleted
  } catch (e) {
    if ((e as { code?: string }).code === "resource_missing") return false
    throw e
  }
}

// #66, #70 : crée la session Stripe Checkout d'une commande que
// reserverCommande vient de passer à EN_ATTENTE_PAIEMENT : paiement unique
// (mode payment) ou 3 versements (mode subscription). Les montants sont relus
// en base (RM-09). Retourne l'adresse de la page de paiement Stripe.
export async function creerSessionPaiement(
  compte: { compteId: number; email: string },
  commandeId: number,
  origine: string,
): Promise<string> {
  const commande = await prisma.commande.findFirstOrThrow({
    where: {
      commandeId,
      compteId: compte.compteId,
      statut: "EN_ATTENTE_PAIEMENT",
      stripeCheckoutSessionId: null,
    },
    select: {
      numero: true,
      modePaiement: true,
      totalCents: true,
      tpsCents: true,
      tvqCents: true,
      inscriptions: {
        orderBy: { inscriptionId: "asc" },
        select: { nomCoursSnapshot: true, prixInscriptionCents: true, rabaisCents: true },
      },
    },
  })
  const metadata = { commandeId: String(commandeId) }
  const parametresMode: Stripe.Checkout.SessionCreateParams =
    commande.modePaiement === "VERSEMENTS_MENSUELS"
      ? {
          mode: "subscription",
          line_items: [
            construireLigneVersement(commande.numero, repartirVersements(commande.totalCents)),
          ],
          subscription_data: { metadata },
        }
      : {
          mode: "payment",
          line_items: construireLignesCheckout(commande),
          payment_intent_data: { metadata },
        }
  const customer = await obtenirClientStripe(compte)
  const { expiresAtStripe, expireLe } = calculerExpirations(Date.now())

  const session = await stripe().checkout.sessions.create(
    {
      ...parametresMode,
      // Carte seulement : le paiement est connu dès checkout.session.completed
      // (pas de moyen de paiement différé à suivre).
      allowed_payment_method_types: ["card"],
      customer,
      client_reference_id: String(commandeId),
      metadata,
      expires_at: expiresAtStripe,
      locale: "fr-CA",
      success_url: `${origine}/confirmation?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origine}/panier?paiement=annule`,
    },
    // Une requête répétée par le réseau ne crée pas deux sessions pour la même réservation.
    { idempotencyKey: `checkout-commande-${commandeId}-${expiresAtStripe}` },
  )
  if (!session.url) throw new Error(`Session Stripe ${session.id} sans adresse de paiement.`)

  const { count } = await prisma.commande.updateMany({
    where: { commandeId, statut: "EN_ATTENTE_PAIEMENT", stripeCheckoutSessionId: null },
    data: { stripeCheckoutSessionId: session.id, expireLe },
  })
  if (count === 0) {
    await stripe().checkout.sessions.expire(session.id)
    throw new Error(`Commande ${commandeId} modifiée pendant la création de la session Stripe.`)
  }
  return session.url
}

// Échec de la création de la session Stripe : la réservation est défaite pour
// que le parent retrouve son panier. Si un nouveau panier a été ouvert entre-temps,
// la réservation est annulée (ses places sont libérées).
export async function defaireReservation(compteId: number, commandeId: number): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const autrePanier = await tx.commande.findFirst({
      where: { compteId, statut: "PANIER" },
      select: { commandeId: true },
    })
    const reservation = {
      commandeId,
      compteId,
      statut: "EN_ATTENTE_PAIEMENT",
      stripeCheckoutSessionId: null,
    } as const
    if (autrePanier) {
      await tx.inscriptionEleve.updateMany({
        where: { commande: reservation },
        data: { statut: "ANNULEE" },
      })
      await tx.commande.updateMany({ where: reservation, data: { statut: "ANNULEE" } })
    } else {
      await tx.commande.updateMany({ where: reservation, data: { statut: "PANIER" } })
    }
  })
}

// Après une carte refusée ou un retour depuis Stripe, les places restent
// réservées (cahier § 3.4) : adresse de la session Stripe encore ouverte de la
// commande en attente du compte, pour reprendre le paiement. null sinon.
export async function adresseReprisePaiement(compteId: number): Promise<string | null> {
  const commande = await prisma.commande.findFirst({
    where: {
      compteId,
      statut: "EN_ATTENTE_PAIEMENT",
      expireLe: { gt: new Date() },
      stripeCheckoutSessionId: { not: null },
    },
    orderBy: { commandeId: "desc" },
    select: { stripeCheckoutSessionId: true },
  })
  if (!commande?.stripeCheckoutSessionId) return null

  const session = await stripe().checkout.sessions.retrieve(commande.stripeCheckoutSessionId)
  return session.status === "open" ? session.url : null
}
