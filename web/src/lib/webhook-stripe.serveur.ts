import type Stripe from "stripe"
import { prisma } from "@/lib/db"
import { Prisma } from "@/generated/prisma/client"
import { convertirEnEcheancier } from "@/lib/echeancier.serveur"
import { placesRestantesPourCours } from "@/lib/places.serveur"
import { stripe } from "@/lib/stripe"
import { calculerEcheances, repartirVersements } from "@/lib/versements"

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
        case "invoice.paid":
          return enregistrerVersement(tx, event.data.object)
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

// Identifiant d'un objet Stripe développé ou non.
function idStripe(objet: string | { id: string } | null | undefined): string | null {
  return typeof objet === "string" ? objet : (objet?.id ?? null)
}

type CommandeLue = NonNullable<Awaited<ReturnType<typeof lireCommandeDeSession>>>

// checkout.session.completed : paiement unique (commande PAYEE) ou premier
// des 3 versements (commande EN_COURS_VERSEMENTS, #70). Inscriptions CONFIRMEE.
// Aucune place n'est confirmée avant ce webhook signé.
async function confirmerPaiement(
  tx: Tx,
  session: Stripe.Checkout.Session,
): Promise<ResultatWebhook> {
  const versements = session.mode === "subscription"
  if ((session.mode !== "payment" && !versements) || session.payment_status !== "paid") {
    return "ignore"
  }

  const commande = await lireCommandeDeSession(tx, session.id)
  if (!commande) {
    console.warn(`Webhook Stripe : aucune commande pour la session ${session.id}.`)
    return "ignore"
  }
  const confirmer = versements ? marquerEnVersements : marquerPayee

  if (commande.statut === "EN_ATTENTE_PAIEMENT") {
    await confirmer(tx, commande, session)
    return "traite"
  }

  // Paiement reçu après l'expiration locale de la réservation (webhook en retard).
  // Les places sont confirmées si elles sont encore libres, sinon le parent est
  // remboursé en entier (et l'abonnement arrêté s'il s'agit de versements).
  if (commande.statut === "ANNULEE") {
    if (await placesEncoreLibres(tx, commande)) {
      await confirmer(tx, commande, session)
    } else {
      await rembourserPaiementTardif(tx, commande.commandeId, session)
    }
    return "traite"
  }

  return "ignore"
}

function confirmerInscriptions(tx: Tx, commandeId: number) {
  return tx.inscriptionEleve.updateMany({
    where: { commandeId, statut: { in: ["EN_ATTENTE_PAIEMENT", "ANNULEE"] } },
    data: { statut: "CONFIRMEE" },
  })
}

async function marquerPayee(
  tx: Tx,
  commande: CommandeLue,
  session: Stripe.Checkout.Session,
): Promise<void> {
  await confirmerInscriptions(tx, commande.commandeId)
  await tx.commande.update({ where: { commandeId: commande.commandeId }, data: { statut: "PAYEE" } })
  await creerPaiement(tx, commande.commandeId, session, idStripe(session.payment_intent))
}

// #70 : premier versement payé. Les 3 Paiement sont créés avec leurs échéances
// (le premier PAYE), puis l'abonnement Stripe est converti en échéancier qui
// s'arrête après le 3e prélèvement (RM-04). L'appel à Stripe a lieu dans la
// transaction : s'il échoue, Stripe renverra l'événement.
async function marquerEnVersements(
  tx: Tx,
  commande: CommandeLue,
  session: Stripe.Checkout.Session,
): Promise<void> {
  const subscriptionId = idStripe(session.subscription)
  if (!subscriptionId) throw new Error(`Session ${session.id} sans abonnement.`)
  const montants = repartirVersements(commande.totalCents)
  const maintenant = new Date()
  const echeances = calculerEcheances(maintenant)

  await confirmerInscriptions(tx, commande.commandeId)
  await tx.commande.update({
    where: { commandeId: commande.commandeId },
    data: { statut: "EN_COURS_VERSEMENTS", stripeSubscriptionId: subscriptionId },
  })
  await tx.paiement.createMany({
    data: montants.map((montantCents, i) => ({
      commandeId: commande.commandeId,
      montantCents,
      dateEcheance: echeances[i],
      ...(i === 0
        ? { statut: "PAYE" as const, datePaiement: maintenant, stripeInvoiceId: idStripe(session.invoice) }
        : { statut: "EN_ATTENTE" as const }),
    })),
  })
  await convertirEnEcheancier(subscriptionId, montants)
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
): Promise<void> {
  const paymentIntentId = await paymentIntentDeSession(session)
  if (!paymentIntentId) throw new Error(`Session ${session.id} payée sans PaymentIntent.`)
  const subscriptionId = idStripe(session.subscription)
  if (subscriptionId) {
    // Versements : arrêter l'abonnement avant de rembourser le premier versement.
    await stripe().subscriptions.cancel(subscriptionId, {}, {
      idempotencyKey: `annulation-tardive-${subscriptionId}`,
    })
  }
  await stripe().refunds.create(
    { payment_intent: paymentIntentId, metadata: { commandeId: String(commandeId) } },
    { idempotencyKey: `remboursement-tardif-${paymentIntentId}` },
  )
  await creerPaiement(tx, commandeId, session, paymentIntentId)
  await tx.commande.update({ where: { commandeId }, data: { statut: "REMBOURSEE" } })
  console.warn(`Commande ${commandeId} payée après expiration, places prises : remboursée.`)
}

// PaymentIntent du paiement d'une session : direct en paiement unique, ou celui
// de la première facture de l'abonnement.
async function paymentIntentDeSession(session: Stripe.Checkout.Session): Promise<string | null> {
  const direct = idStripe(session.payment_intent)
  if (direct) return direct
  const factureId = idStripe(session.invoice)
  if (!factureId) return null
  const paiements = await stripe().invoicePayments.list({ invoice: factureId, limit: 1 })
  return idStripe(paiements.data[0]?.payment.payment_intent)
}

// #70 : invoice.paid d'un abonnement de versements. Le Paiement suivant passe à
// PAYE; au dernier, la commande passe à PAYEE. Le premier versement est déjà
// enregistré par checkout.session.completed (même facture : ignorée ici).
async function enregistrerVersement(tx: Tx, facture: Stripe.Invoice): Promise<ResultatWebhook> {
  const subscriptionId = idStripe(facture.parent?.subscription_details?.subscription)
  if (!subscriptionId) return "ignore"
  const commande = await tx.commande.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
    select: { commandeId: true },
  })
  // Facture arrivée avant checkout.session.completed : le premier versement y sera enregistré.
  if (!commande) return "ignore"
  await tx.$queryRaw`SELECT 1 FROM "Commande" WHERE "commandeId" = ${commande.commandeId} FOR UPDATE`

  const dejaEnregistree = await tx.paiement.findFirst({
    where: { commandeId: commande.commandeId, stripeInvoiceId: facture.id },
    select: { paiementId: true },
  })
  if (dejaEnregistree) return "ignore"

  const prochain = await tx.paiement.findFirst({
    where: { commandeId: commande.commandeId, statut: { in: ["EN_ATTENTE", "ECHOUE"] } },
    orderBy: { dateEcheance: "asc" },
    select: { paiementId: true, montantCents: true },
  })
  if (!prochain) {
    console.warn(`Facture ${facture.id} payée sans versement attendu (commande ${commande.commandeId}).`)
    return "ignore"
  }
  if (facture.amount_paid !== prochain.montantCents) {
    console.warn(
      `Facture ${facture.id} : ${facture.amount_paid} cents payés, ${prochain.montantCents} attendus.`,
    )
  }
  await tx.paiement.update({
    where: { paiementId: prochain.paiementId },
    data: { statut: "PAYE", datePaiement: new Date(), stripeInvoiceId: facture.id },
  })

  const restants = await tx.paiement.count({
    where: { commandeId: commande.commandeId, statut: { not: "PAYE" } },
  })
  // Un versement payé après un échec (US-09) remet la commande en cours.
  await tx.commande.updateMany({
    where: { commandeId: commande.commandeId, statut: { in: ["EN_COURS_VERSEMENTS", "EN_RETARD"] } },
    data: { statut: restants === 0 ? "PAYEE" : "EN_COURS_VERSEMENTS" },
  })
  return "traite"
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
