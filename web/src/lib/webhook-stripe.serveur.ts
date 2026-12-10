import type Stripe from "stripe"
import { prisma } from "@/lib/db"
import { Prisma } from "@/generated/prisma/client"
import { convertirEnEcheancier } from "@/lib/echeancier.serveur"
import { placesRestantesPourCours } from "@/lib/places.serveur"
import { demandeIdDeMetadonnees, marquerDemandeRemboursee } from "@/lib/remboursement-admin.serveur"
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
        case "invoice.payment_failed":
          return enregistrerEchecVersement(tx, event.data.object)
        case "charge.refunded":
          return enregistrerRemboursement(tx, event.data.object)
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

// Commande d'un abonnement de versements, verrouillée. null si la facture ne
// vient pas d'un abonnement connu (par exemple arrivée avant
// checkout.session.completed : le premier versement y sera enregistré).
async function lireCommandeDeFacture(tx: Tx, facture: Stripe.Invoice) {
  const subscriptionId = idStripe(facture.parent?.subscription_details?.subscription)
  if (!subscriptionId) return null
  const commande = await tx.commande.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
    select: { commandeId: true },
  })
  if (!commande) return null
  await tx.$queryRaw`SELECT 1 FROM "Commande" WHERE "commandeId" = ${commande.commandeId} FOR UPDATE`
  return tx.commande.findUniqueOrThrow({
    where: { commandeId: commande.commandeId },
    select: { commandeId: true, statut: true },
  })
}

// Versement concerné par une facture : celui déjà lié à cette facture (nouvelle
// tentative après un échec), sinon le prochain versement non payé.
async function versementDeFacture(tx: Tx, commandeId: number, factureId: string) {
  const selection = { paiementId: true, montantCents: true, statut: true } as const
  return (
    (await tx.paiement.findFirst({
      where: { commandeId, stripeInvoiceId: factureId },
      select: selection,
    })) ??
    (await tx.paiement.findFirst({
      where: { commandeId, statut: { in: ["EN_ATTENTE", "ECHOUE"] }, stripeInvoiceId: null },
      orderBy: { dateEcheance: "asc" },
      select: selection,
    }))
  )
}

// #70 : invoice.paid d'un abonnement de versements. Le versement passe à PAYE;
// au dernier, la commande passe à PAYEE. Un versement régularisé après un échec
// (US-09, #71) remet la commande EN_COURS_VERSEMENTS. Le premier versement est
// déjà enregistré par checkout.session.completed (même facture : ignorée ici).
async function enregistrerVersement(tx: Tx, facture: Stripe.Invoice): Promise<ResultatWebhook> {
  const commande = await lireCommandeDeFacture(tx, facture)
  if (!commande) return "ignore"

  const versement = await versementDeFacture(tx, commande.commandeId, facture.id)
  if (!versement) {
    console.warn(`Facture ${facture.id} payée sans versement attendu (commande ${commande.commandeId}).`)
    return "ignore"
  }
  if (versement.statut === "PAYE") return "ignore"
  if (facture.amount_paid !== versement.montantCents) {
    console.warn(
      `Facture ${facture.id} : ${facture.amount_paid} cents payés, ${versement.montantCents} attendus.`,
    )
  }
  await tx.paiement.update({
    where: { paiementId: versement.paiementId },
    data: { statut: "PAYE", datePaiement: new Date(), stripeInvoiceId: facture.id },
  })

  const restants = await tx.paiement.count({
    where: { commandeId: commande.commandeId, statut: { not: "PAYE" } },
  })
  // Encore en retard si un autre versement est toujours en échec.
  const enEchec = await tx.paiement.count({
    where: { commandeId: commande.commandeId, statut: "ECHOUE" },
  })
  await tx.commande.updateMany({
    where: { commandeId: commande.commandeId, statut: { in: ["EN_COURS_VERSEMENTS", "EN_RETARD"] } },
    data: { statut: restants === 0 ? "PAYEE" : enEchec > 0 ? "EN_RETARD" : "EN_COURS_VERSEMENTS" },
  })
  return "traite"
}

// #71, RM-05 : invoice.payment_failed d'un versement mensuel. Le versement
// passe à ECHOUE et la commande à EN_RETARD; les inscriptions restent
// confirmées (période de grâce de 7 jours, voir retards.ts). Stripe envoie
// lui-même le courriel au parent et retente le prélèvement.
async function enregistrerEchecVersement(
  tx: Tx,
  facture: Stripe.Invoice,
): Promise<ResultatWebhook> {
  // Le premier versement est payé dans Checkout : un refus y est affiché au parent.
  if (facture.billing_reason === "subscription_create") return "ignore"
  const commande = await lireCommandeDeFacture(tx, facture)
  if (!commande || !["EN_COURS_VERSEMENTS", "EN_RETARD"].includes(commande.statut)) return "ignore"

  const versement = await versementDeFacture(tx, commande.commandeId, facture.id)
  if (!versement || versement.statut !== "EN_ATTENTE") return "ignore" // déjà en échec ou payé
  await tx.paiement.update({
    where: { paiementId: versement.paiementId },
    data: { statut: "ECHOUE", stripeInvoiceId: facture.id },
  })
  await tx.commande.update({
    where: { commandeId: commande.commandeId },
    data: { statut: "EN_RETARD" },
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

// #78 : charge.refunded. L'objet Charge ne contient plus ses remboursements
// (API Stripe récente) : on les lit, puis on traite ceux qui portent une
// demande (metadata.demandeId, ajoutée à l'approbation #77). Les autres sont
// ignorés : paiement tardif remboursé d'office (commande déjà REMBOURSEE), ou
// remboursement fait à la main dans Stripe, que l'admin enregistre dans
// /admin/remboursements (#148) faute de savoir quelle inscription il vise.
async function enregistrerRemboursement(tx: Tx, charge: Stripe.Charge): Promise<ResultatWebhook> {
  const remboursements = await stripe().refunds.list({ charge: charge.id, limit: 100 })
  let traite = false
  for (const remboursement of remboursements.data) {
    if (remboursement.status === "failed" || remboursement.status === "canceled") continue
    const demandeId = demandeIdDeMetadonnees(remboursement.metadata)
    if (demandeId === null) continue
    if (await marquerDemandeRemboursee(tx, demandeId, remboursement.id)) traite = true
  }
  return traite ? "traite" : "ignore"
}
