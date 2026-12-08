import { prisma } from "@/lib/db"
import { Prisma } from "@/generated/prisma/client"
import { stripe } from "@/lib/stripe"

type Tx = Prisma.TransactionClient

// US-12 (#77, #78) : traitement des demandes de remboursement par l'administration.
// Les appelants vérifient le rôle ADMIN (exigerAdmin) avant d'appeler ces fonctions.

export type ResultatTraitement = { ok: boolean; message: string }

const MESSAGE_DEJA_TRAITEE = "Cette demande a déjà été traitée."

// Demandes à traiter d'abord (DEMANDEE), puis les plus récentes.
export async function listerDemandesRemboursement() {
  const demandes = await prisma.demandeRemboursement.findMany({
    orderBy: { demandeLe: "desc" },
    select: {
      demandeId: true,
      motif: true,
      montantCents: true,
      statut: true,
      demandeLe: true,
      traiteLe: true,
      commande: {
        select: { numero: true, compte: { select: { prenom: true, nom: true, email: true } } },
      },
      inscription: {
        select: {
          nomCoursSnapshot: true,
          eleve: { select: { prenom: true, nom: true } },
          cours: { select: { dateDebutSession: true } },
        },
      },
    },
  })
  return [
    ...demandes.filter((d) => d.statut === "DEMANDEE"),
    ...demandes.filter((d) => d.statut !== "DEMANDEE"),
  ]
}

// Verrouille la ligne d'inscription de la demande : même verrou que
// demanderRemboursement (#76), pour qu'une nouvelle demande et le traitement
// d'une demande ne se croisent pas.
async function verrouillerInscriptionDeDemande(tx: Tx, demandeId: number) {
  const demande = await tx.demandeRemboursement.findUnique({
    where: { demandeId },
    select: { inscriptionId: true },
  })
  if (!demande) return null
  await tx.$queryRaw`SELECT 1 FROM "InscriptionEleve" WHERE "inscriptionId" = ${demande.inscriptionId} FOR UPDATE`
  return demande
}

// Refuser : DEMANDEE → REFUSEE. updateMany conditionnel = atomique : si deux
// administrateurs cliquent en même temps, un seul change le statut.
export async function refuserDemande(demandeId: number): Promise<ResultatTraitement> {
  const { count } = await prisma.demandeRemboursement.updateMany({
    where: { demandeId, statut: "DEMANDEE" },
    data: { statut: "REFUSEE", traiteLe: new Date() },
  })
  if (count === 0) return { ok: false, message: MESSAGE_DEJA_TRAITEE }
  return { ok: true, message: "La demande est refusée. Le parent voit le statut dans « Mes commandes »." }
}

// Approuver : 1) en transaction, DEMANDEE → APPROUVEE (atomique) et lecture du
// PaymentIntent ; 2) hors transaction (aucun verrou gardé pendant l'appel
// réseau, cf. #136), remboursement Stripe du montant calculé à la demande
// (RM-07). La clé d'idempotence empêche un double remboursement si l'action
// est relancée. La place est libérée seulement par le webhook charge.refunded (#78).
export async function approuverDemande(demandeId: number): Promise<ResultatTraitement> {
  const approbation = await prisma.$transaction(async (tx) => {
    const verrou = await verrouillerInscriptionDeDemande(tx, demandeId)
    if (!verrou) return null

    const { count } = await tx.demandeRemboursement.updateMany({
      where: {
        demandeId,
        statut: "DEMANDEE",
        inscription: { statut: "CONFIRMEE" },
        commande: { statut: "PAYEE", modePaiement: "UNIQUE" },
      },
      data: { statut: "APPROUVEE", traiteLe: new Date() },
    })
    if (count === 0) return null

    const demande = await tx.demandeRemboursement.findUniqueOrThrow({
      where: { demandeId },
      select: { montantCents: true, commandeId: true },
    })
    const paiement = await tx.paiement.findFirst({
      where: { commandeId: demande.commandeId, statut: "PAYE", stripePaymentIntentId: { not: null } },
      select: { stripePaymentIntentId: true },
    })
    if (!paiement?.stripePaymentIntentId) {
      throw new Error(`Commande ${demande.commandeId} payée sans PaymentIntent.`)
    }
    return { montantCents: demande.montantCents, paymentIntentId: paiement.stripePaymentIntentId }
  })
  if (!approbation) {
    return { ok: false, message: "Cette demande a déjà été traitée ou l'inscription n'est plus remboursable." }
  }

  try {
    const remboursement = await stripe().refunds.create(
      {
        payment_intent: approbation.paymentIntentId,
        amount: approbation.montantCents,
        metadata: { demandeId: String(demandeId) },
      },
      { idempotencyKey: `remboursement-demande-${demandeId}` },
    )
    // Le webhook a pu passer avant : ne pas écraser un statut REMBOURSEE.
    await prisma.demandeRemboursement.updateMany({
      where: { demandeId, stripeRefundId: null },
      data: { stripeRefundId: remboursement.id },
    })
  } catch (erreur) {
    console.error(`Remboursement Stripe de la demande ${demandeId} en échec`, erreur)
    // Retour à DEMANDEE pour pouvoir réessayer (même clé d'idempotence).
    await prisma.demandeRemboursement.updateMany({
      where: { demandeId, statut: "APPROUVEE", stripeRefundId: null },
      data: { statut: "DEMANDEE", traiteLe: null },
    })
    return { ok: false, message: "Le remboursement Stripe a échoué. La demande reste à traiter : réessayez plus tard." }
  }
  return {
    ok: true,
    message: "Remboursement envoyé à Stripe. La place sera libérée dès la confirmation de Stripe.",
  }
}

// #78 : un remboursement Stripe lié à une demande (metadata.demandeId) est
// confirmé. Demande et inscription REMBOURSEE (la place se libère : seules
// CONFIRMEE et EN_ATTENTE_PAIEMENT occupent une place), commande REMBOURSEE si
// toutes ses inscriptions sont REMBOURSEE ou ANNULEE. Retourne false si rien
// n'a changé (demande inconnue ou déjà remboursée).
export async function marquerDemandeRemboursee(
  tx: Tx,
  demandeId: number,
  stripeRefundId: string,
): Promise<boolean> {
  const demande = await tx.demandeRemboursement.findUnique({
    where: { demandeId },
    select: { commandeId: true, inscriptionId: true, statut: true, traiteLe: true },
  })
  if (!demande || demande.statut === "REMBOURSEE") return false

  // Même ordre de verrous que les autres webhooks : la commande, puis l'inscription.
  await tx.$queryRaw`SELECT 1 FROM "Commande" WHERE "commandeId" = ${demande.commandeId} FOR UPDATE`
  await tx.$queryRaw`SELECT 1 FROM "InscriptionEleve" WHERE "inscriptionId" = ${demande.inscriptionId} FOR UPDATE`

  const maintenant = new Date()
  await tx.demandeRemboursement.update({
    where: { demandeId },
    data: { statut: "REMBOURSEE", stripeRefundId, traiteLe: demande.traiteLe ?? maintenant },
  })
  await tx.inscriptionEleve.update({
    where: { inscriptionId: demande.inscriptionId },
    data: { statut: "REMBOURSEE" },
  })
  const encoreActives = await tx.inscriptionEleve.count({
    where: { commandeId: demande.commandeId, statut: { notIn: ["REMBOURSEE", "ANNULEE"] } },
  })
  if (encoreActives === 0) {
    await tx.commande.update({
      where: { commandeId: demande.commandeId },
      data: { statut: "REMBOURSEE" },
    })
  }
  return true
}

// Identifiant de demande lu dans les métadonnées d'un remboursement Stripe.
// null : remboursement sans demande (ex. paiement tardif, remboursé d'office).
export function demandeIdDeMetadonnees(metadata: Record<string, string> | null | undefined): number | null {
  const id = Number(metadata?.demandeId)
  return Number.isInteger(id) && id > 0 ? id : null
}
