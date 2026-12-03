import type Stripe from "stripe"
import { prisma } from "@/lib/db"
import { Prisma } from "@/generated/prisma/client"
import { placesRestantesPourCours } from "@/lib/places.serveur"
import { stripe } from "@/lib/stripe"

type Tx = Prisma.TransactionClient

// traite : la base a été modifiée; doublon : event.id déjà reçu (RM-12);
// ignore : événement sans effet (type non géré, session inconnue, déjà traitée).
export type ResultatWebhook = "traite" | "doublon" | "ignore"

// #67 : traite un événement Stripe dont la signature a déjà été vérifiée.
// L'event.id est enregistré dans la même transaction que le traitement : si le
// traitement échoue, rien n'est gardé et Stripe renverra l'événement.
export async function traiterEvenementStripe(event: Stripe.Event): Promise<ResultatWebhook> {
  return prisma.$transaction(
    async (tx) => {
      // ON CONFLICT DO NOTHING : un doublon n'interrompt pas la transaction, et
      // deux livraisons simultanées du même événement attendent l'une l'autre.
      const { count } = await tx.evenementWebhook.createMany({
        data: [{ id: event.id, type: event.type }],
        skipDuplicates: true,
      })
      if (count === 0) return "doublon"

      switch (event.type) {
        case "checkout.session.completed":
          return confirmerPaiement(tx, event.data.object)
        case "checkout.session.expired":
          return annulerSessionExpiree(tx, event.data.object)
        default:
          return "ignore"
      }
    },
    { timeout: 10_000 },
  )
}

const selectionCommande = {
  commandeId: true,
  statut: true,
  totalCents: true,
  inscriptions: { select: { inscriptionId: true, eleveId: true, coursId: true } },
} satisfies Prisma.CommandeSelect

async function lireCommandeDeSession(tx: Tx, sessionId: string) {
  const commande = await tx.commande.findUnique({
    where: { stripeCheckoutSessionId: sessionId },
    select: { commandeId: true },
  })
  if (!commande) return null
  // Sérialise avec l'expiration locale (annulerCommandesExpirees) et les doublons.
  await tx.$queryRaw`SELECT 1 FROM "Commande" WHERE "commandeId" = ${commande.commandeId} FOR UPDATE`
  return tx.commande.findUniqueOrThrow({
    where: { commandeId: commande.commandeId },
    select: selectionCommande,
  })
}

function idPaymentIntent(session: Stripe.Checkout.Session): string | null {
  const pi = session.payment_intent
  return typeof pi === "string" ? pi : (pi?.id ?? null)
}

// checkout.session.completed (paiement unique) : commande PAYEE, inscriptions
// CONFIRMEE, Paiement PAYE. Aucune place n'est confirmée avant ce webhook signé.
async function confirmerPaiement(
  tx: Tx,
  session: Stripe.Checkout.Session,
): Promise<ResultatWebhook> {
  // Les versements mensuels (mode subscription) arrivent avec US-08 (#70).
  if (session.mode !== "payment" || session.payment_status !== "paid") return "ignore"

  const commande = await lireCommandeDeSession(tx, session.id)
  if (!commande) {
    console.warn(`Webhook Stripe : aucune commande pour la session ${session.id}.`)
    return "ignore"
  }
  const paymentIntentId = idPaymentIntent(session)

  if (commande.statut === "EN_ATTENTE_PAIEMENT") {
    await marquerPayee(tx, commande.commandeId, session, paymentIntentId)
    return "traite"
  }

  // Paiement reçu après l'expiration locale de la réservation (webhook en retard).
  // Les places sont confirmées si elles sont encore libres, sinon le parent est
  // remboursé en entier.
  if (commande.statut === "ANNULEE") {
    if (await placesEncoreLibres(tx, commande)) {
      await marquerPayee(tx, commande.commandeId, session, paymentIntentId)
    } else {
      await rembourserPaiementTardif(tx, commande.commandeId, session, paymentIntentId)
    }
    return "traite"
  }

  return "ignore"
}

async function marquerPayee(
  tx: Tx,
  commandeId: number,
  session: Stripe.Checkout.Session,
  paymentIntentId: string | null,
): Promise<void> {
  await tx.inscriptionEleve.updateMany({
    where: { commandeId, statut: { in: ["EN_ATTENTE_PAIEMENT", "ANNULEE"] } },
    data: { statut: "CONFIRMEE" },
  })
  await tx.commande.update({ where: { commandeId }, data: { statut: "PAYEE" } })
  await creerPaiement(tx, commandeId, session, paymentIntentId)
}

async function creerPaiement(
  tx: Tx,
  commandeId: number,
  session: Stripe.Checkout.Session,
  paymentIntentId: string | null,
): Promise<void> {
  const maintenant = new Date()
  await tx.paiement.create({
    data: {
      commandeId,
      // Montant réellement encaissé par Stripe (égal au total figé, voir checkout.ts).
      montantCents: session.amount_total ?? 0,
      dateEcheance: maintenant,
      datePaiement: maintenant,
      statut: "PAYE",
      stripePaymentIntentId: paymentIntentId,
    },
  })
}

// RM-01 : les inscriptions d'une commande annulée ne comptent plus; on vérifie
// sous verrou que leurs places sont encore libres et que l'élève n'a pas été
// inscrit au même cours entre-temps.
async function placesEncoreLibres(
  tx: Tx,
  commande: { commandeId: number; inscriptions: { eleveId: number; coursId: number }[] },
): Promise<boolean> {
  const coursIds = [...new Set(commande.inscriptions.map((i) => i.coursId))].sort((a, b) => a - b)
  if (coursIds.length > 0) {
    await tx.$queryRaw`SELECT 1 FROM "Cours" WHERE "coursId" IN (${Prisma.join(coursIds)}) ORDER BY "coursId" FOR UPDATE`
  }
  const places = await placesRestantesPourCours(coursIds, tx)
  for (const coursId of coursIds) {
    const demandees = commande.inscriptions.filter((i) => i.coursId === coursId).length
    if ((places.get(coursId) ?? 0) < demandees) return false
  }
  const maintenant = new Date()
  for (const i of commande.inscriptions) {
    const active = await tx.inscriptionEleve.findFirst({
      where: {
        eleveId: i.eleveId,
        coursId: i.coursId,
        commandeId: { not: commande.commandeId },
        OR: [
          { statut: "CONFIRMEE" },
          {
            statut: "EN_ATTENTE_PAIEMENT",
            commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: { gt: maintenant } },
          },
        ],
      },
      select: { inscriptionId: true },
    })
    if (active) return false
  }
  return true
}

// Remboursement intégral d'un paiement arrivé trop tard. L'appel à Stripe a
// lieu dans la transaction : s'il échoue, l'événement n'est pas enregistré et
// Stripe le renverra (la clé d'idempotence empêche un double remboursement).
async function rembourserPaiementTardif(
  tx: Tx,
  commandeId: number,
  session: Stripe.Checkout.Session,
  paymentIntentId: string | null,
): Promise<void> {
  if (!paymentIntentId) throw new Error(`Session ${session.id} payée sans PaymentIntent.`)
  await stripe().refunds.create(
    { payment_intent: paymentIntentId, metadata: { commandeId: String(commandeId) } },
    { idempotencyKey: `remboursement-tardif-${paymentIntentId}` },
  )
  await creerPaiement(tx, commandeId, session, paymentIntentId)
  await tx.commande.update({ where: { commandeId }, data: { statut: "REMBOURSEE" } })
  console.warn(`Commande ${commandeId} payée après expiration, places prises : remboursée.`)
}

// checkout.session.expired (RM-02) : commande ANNULEE, places libérées.
async function annulerSessionExpiree(
  tx: Tx,
  session: Stripe.Checkout.Session,
): Promise<ResultatWebhook> {
  const commande = await lireCommandeDeSession(tx, session.id)
  if (!commande || commande.statut !== "EN_ATTENTE_PAIEMENT") return "ignore"

  await tx.inscriptionEleve.updateMany({
    where: { commandeId: commande.commandeId, statut: "EN_ATTENTE_PAIEMENT" },
    data: { statut: "ANNULEE" },
  })
  await tx.commande.update({
    where: { commandeId: commande.commandeId },
    data: { statut: "ANNULEE" },
  })
  return "traite"
}
