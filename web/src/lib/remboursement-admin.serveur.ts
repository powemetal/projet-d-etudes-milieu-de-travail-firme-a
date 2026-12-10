import { z } from "zod"
import { prisma } from "@/lib/db"
import { Prisma } from "@/generated/prisma/client"
import { schemaMotif } from "@/lib/demande-remboursement.serveur"
import { montantPayeInscription, repartirSurVersements } from "@/lib/remboursement"
import { stripe } from "@/lib/stripe"
import { dollarsEnCents } from "@/lib/validation/cours"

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
      stripeRefundId: true,
      commande: {
        select: {
          numero: true,
          modePaiement: true,
          compte: { select: { prenom: true, nom: true, email: true } },
        },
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
    select: { inscriptionId: true, commandeId: true },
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
// Les erreurs (base, Stripe) sont transformées en message pour BoutonTraitement :
// l'admin ne doit jamais tomber sur la page d'erreur de Next (revue de la PR #45).
export async function approuverDemande(demandeId: number): Promise<ResultatTraitement> {
  const mode = await prisma.demandeRemboursement.findUnique({
    where: { demandeId },
    select: { commande: { select: { modePaiement: true } } },
  })
  if (mode?.commande.modePaiement === "VERSEMENTS_MENSUELS") return approuverAnnulationVersements(demandeId)

  let approbation: Awaited<ReturnType<typeof approuverDansLaBase>>
  try {
    approbation = await approuverDansLaBase(demandeId)
  } catch (erreur) {
    // Transaction annulée : la demande reste DEMANDEE.
    console.error(`Approbation de la demande ${demandeId} : transaction annulée`, erreur)
    return { ok: false, message: "L'approbation n'a pas pu être enregistrée. Rien n'a été modifié : réessayez." }
  }
  if (approbation === "sans-paiement") {
    return {
      ok: false,
      message:
        "Aucun paiement Stripe n'est associé à cette commande : le remboursement ne peut pas être fait ici. La demande reste à traiter.",
    }
  }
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
    return { ok: false, message: messageEchecStripe(erreur) }
  }
  return {
    ok: true,
    message: "Remboursement envoyé à Stripe. La place sera libérée dès la confirmation de Stripe.",
  }
}

// Stripe garde la réponse d'une clé d'idempotence pendant 24 h : un refus (4xx,
// sauf 429 « trop de requêtes ») sera renvoyé tel quel à chaque nouvel essai.
// Une panne (5xx, réseau, 429) peut réussir au prochain essai.
export function messageEchecStripe(erreur: unknown): string {
  const code = (erreur as { statusCode?: number } | null)?.statusCode
  if (code !== undefined && code >= 400 && code < 500 && code !== 429) {
    return "Stripe a refusé ce remboursement. Réessayer ne changera rien avant 24 h : vérifiez le paiement dans le tableau de bord Stripe. La demande reste à traiter."
  }
  return "Le remboursement Stripe a échoué. La demande reste à traiter : réessayez plus tard."
}

// Transaction : paiement vérifié d'abord (sans paiement, rien ne change), puis
// DEMANDEE → APPROUVEE (atomique). Retourne de quoi rembourser, null si la
// demande n'est plus approuvable, ou "sans-paiement".
function approuverDansLaBase(demandeId: number) {
  return prisma.$transaction(async (tx) => {
    const verrou = await verrouillerInscriptionDeDemande(tx, demandeId)
    if (!verrou) return null

    const paiement = await tx.paiement.findFirst({
      where: { commandeId: verrou.commandeId, statut: "PAYE", stripePaymentIntentId: { not: null } },
      select: { stripePaymentIntentId: true },
    })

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
    // Demande approuvable mais commande sans PaymentIntent : l'approbation est
    // annulée (la demande reste DEMANDEE).
    if (!paiement?.stripePaymentIntentId) {
      await tx.demandeRemboursement.update({
        where: { demandeId },
        data: { statut: "DEMANDEE", traiteLe: null },
      })
      return "sans-paiement" as const
    }

    const demande = await tx.demandeRemboursement.findUniqueOrThrow({
      where: { demandeId },
      select: { montantCents: true },
    })
    return { montantCents: demande.montantCents, paymentIntentId: paiement.stripePaymentIntentId }
  })
}

// #146, RM-06 : approbation d'une demande d'annulation de versements.
// 1) transaction : DEMANDEE → APPROUVEE (atomique) et lecture des versements
// payés; 2) hors transaction : abonnement Stripe annulé (plus de versements
// futurs), puis remboursement du montant RM-07 calculé à la demande, réparti
// sur les versements payés. Les places sont libérées par le webhook
// charge.refunded.
// Reprise : une fois l'abonnement annulé, un échec laisse la demande APPROUVEE
// sans remboursement enregistré (« remboursement à reprendre ») : « Refuser »
// est bloqué, et approuver à nouveau termine seulement les remboursements
// manquants. Retour à DEMANDEE seulement si rien n'a encore été fait chez Stripe.
async function approuverAnnulationVersements(demandeId: number): Promise<ResultatTraitement> {
  let approbation: Awaited<ReturnType<typeof approuverVersementsDansLaBase>>
  try {
    approbation = await approuverVersementsDansLaBase(demandeId)
  } catch (erreur) {
    console.error(`Approbation de la demande ${demandeId} : transaction annulée`, erreur)
    return { ok: false, message: "L'approbation n'a pas pu être enregistrée. Rien n'a été modifié : réessayez." }
  }
  if (!approbation) {
    return { ok: false, message: "Cette demande a déjà été traitée ou la commande n'est plus annulable." }
  }

  let abonnementAnnule = approbation.reprise
  try {
    if (approbation.subscriptionId && !abonnementAnnule) {
      try {
        await stripe().subscriptions.cancel(approbation.subscriptionId, {}, {
          idempotencyKey: `annulation-demande-${demandeId}`,
        })
      } catch (erreur) {
        // Abonnement déjà terminé (dernier versement payé) : rien à arrêter.
        if ((erreur as { statusCode?: number } | null)?.statusCode !== 404) throw erreur
      }
    }
    abonnementAnnule = true
    // Le webhook charge.refunded ne réagit qu'à metadata.demandeId : seul le
    // DERNIER remboursement la porte. Les places ne sont donc libérées qu'une
    // fois tous les remboursements créés.
    // Les clés d'idempotence de Stripe ne tiennent qu'environ 24 h : avant
    // chaque création, on lit ce qui est déjà remboursé pour cette demande sur
    // le PaymentIntent et on ne crée que le manquant (aucun doublon à la reprise).
    const parts = repartirSurVersements(approbation.montantCents, approbation.versements)
    let dernierRemboursementId: string | null = null
    for (const [i, part] of parts.entries()) {
      const versement = approbation.versements.find((v) => v.paiementId === part.paiementId)
      const paymentIntentId = versement ? await paymentIntentDuVersement(versement) : null
      if (!paymentIntentId) throw new Error(`Versement ${part.paiementId} sans PaymentIntent.`)

      const existants = await remboursementsDeLaDemande(paymentIntentId, demandeId)
      const dejaCents = existants.reduce((somme, r) => somme + r.amount, 0)
      const resteCents = part.montantCents - dejaCents
      if (resteCents <= 0) {
        dernierRemboursementId = existants[0]?.id ?? dernierRemboursementId
        continue
      }
      const cle = `remboursement-demande-${demandeId}-${part.paiementId}`
      const derniere = i === parts.length - 1
      const remboursement = await stripe().refunds.create(
        {
          payment_intent: paymentIntentId,
          amount: resteCents,
          metadata: derniere
            ? { demandeId: String(demandeId) }
            : { annulationVersementsDemandeId: String(demandeId) },
        },
        { idempotencyKey: dejaCents > 0 ? `${cle}-reste-${resteCents}` : cle },
      )
      dernierRemboursementId = remboursement.id
    }
    if (dernierRemboursementId) {
      await prisma.demandeRemboursement.updateMany({
        where: { demandeId, stripeRefundId: null },
        data: { stripeRefundId: dernierRemboursementId },
      })
    }
  } catch (erreur) {
    console.error(`Annulation des versements de la demande ${demandeId} en échec`, erreur)
    if (!abonnementAnnule) {
      await prisma.demandeRemboursement.updateMany({
        where: { demandeId, statut: "APPROUVEE", stripeRefundId: null },
        data: { statut: "DEMANDEE", traiteLe: null },
      })
      return { ok: false, message: messageEchecStripe(erreur) }
    }
    return {
      ok: false,
      message: `L'abonnement est annulé, mais les remboursements ne sont pas terminés : la demande reste approuvée. Cliquez à nouveau sur « Reprendre le remboursement » (seul le montant manquant sera remboursé). ${messageEchecStripe(erreur)}`,
    }
  }
  return {
    ok: true,
    message:
      "Abonnement annulé et remboursement envoyé à Stripe. Les places seront libérées dès la confirmation de Stripe.",
  }
}

// Remboursements déjà créés chez Stripe pour cette demande sur ce PaymentIntent
// (les échoués ou annulés ne comptent pas), les plus récents d'abord.
async function remboursementsDeLaDemande(paymentIntentId: string, demandeId: number) {
  const liste = await stripe().refunds.list({ payment_intent: paymentIntentId, limit: 100 })
  const id = String(demandeId)
  return liste.data.filter(
    (r) =>
      r.status !== "failed" &&
      r.status !== "canceled" &&
      (r.metadata?.demandeId === id || r.metadata?.annulationVersementsDemandeId === id),
  )
}

// PaymentIntent d'un versement : enregistré pour le premier (Checkout), lu
// dans la facture Stripe pour les suivants.
async function paymentIntentDuVersement(v: {
  stripePaymentIntentId: string | null
  stripeInvoiceId: string | null
}): Promise<string | null> {
  if (v.stripePaymentIntentId) return v.stripePaymentIntentId
  if (!v.stripeInvoiceId) return null
  const paiements = await stripe().invoicePayments.list({ invoice: v.stripeInvoiceId, limit: 1 })
  const pi = paiements.data[0]?.payment.payment_intent
  return typeof pi === "string" ? pi : (pi?.id ?? null)
}

function approuverVersementsDansLaBase(demandeId: number) {
  return prisma.$transaction(async (tx) => {
    const lue = await tx.demandeRemboursement.findUnique({
      where: { demandeId },
      select: { commandeId: true, inscriptionId: true, statut: true, stripeRefundId: true },
    })
    if (!lue) return null
    await verrouillerCommandeEtInscription(tx, lue.commandeId, lue.inscriptionId)

    const { count } = await tx.demandeRemboursement.updateMany({
      where: {
        demandeId,
        statut: "DEMANDEE",
        inscription: { statut: "CONFIRMEE" },
        commande: { statut: { in: ["EN_COURS_VERSEMENTS", "EN_RETARD", "PAYEE"] }, modePaiement: "VERSEMENTS_MENSUELS" },
      },
      data: { statut: "APPROUVEE", traiteLe: new Date() },
    })
    // Reprise : déjà APPROUVEE (abonnement annulé) sans remboursement enregistré.
    const reprise = count === 0 && lue.statut === "APPROUVEE" && lue.stripeRefundId === null
    if (count === 0 && !reprise) return null

    const demande = await tx.demandeRemboursement.findUniqueOrThrow({
      where: { demandeId },
      select: {
        montantCents: true,
        commande: {
          select: {
            stripeSubscriptionId: true,
            paiements: {
              where: { statut: "PAYE" },
              select: {
                paiementId: true,
                montantCents: true,
                dateEcheance: true,
                stripePaymentIntentId: true,
                stripeInvoiceId: true,
              },
            },
          },
        },
      },
    })
    return {
      reprise,
      montantCents: demande.montantCents,
      subscriptionId: demande.commande.stripeSubscriptionId,
      versements: demande.commande.paiements,
    }
  })
}

// Même ordre de verrous que les webhooks : la commande, puis l'inscription.
async function verrouillerCommandeEtInscription(tx: Tx, commandeId: number, inscriptionId: number) {
  await tx.$queryRaw`SELECT 1 FROM "Commande" WHERE "commandeId" = ${commandeId} FOR UPDATE`
  await tx.$queryRaw`SELECT 1 FROM "InscriptionEleve" WHERE "inscriptionId" = ${inscriptionId} FOR UPDATE`
}

// Inscription REMBOURSEE (la place se libère : seules CONFIRMEE et
// EN_ATTENTE_PAIEMENT occupent une place), commande REMBOURSEE si toutes ses
// inscriptions sont REMBOURSEE ou ANNULEE. Verrous déjà pris par l'appelant.
async function libererInscriptionRemboursee(tx: Tx, commandeId: number, inscriptionId: number) {
  await tx.inscriptionEleve.update({
    where: { inscriptionId },
    data: { statut: "REMBOURSEE" },
  })
  const encoreActives = await tx.inscriptionEleve.count({
    where: { commandeId, statut: { notIn: ["REMBOURSEE", "ANNULEE"] } },
  })
  if (encoreActives === 0) {
    await tx.commande.update({
      where: { commandeId },
      data: { statut: "REMBOURSEE" },
    })
  }
}

// #78 : un remboursement Stripe lié à une demande (metadata.demandeId) est
// confirmé : demande REMBOURSEE, puis libererInscriptionRemboursee. Aussi
// appelé pour une demande remboursée à la main dans Stripe (#148) :
// stripeRefundId null garde la référence déjà enregistrée. Retourne false si
// rien n'a changé (demande inconnue ou déjà remboursée).
export async function marquerDemandeRemboursee(
  tx: Tx,
  demandeId: number,
  stripeRefundId: string | null,
): Promise<boolean> {
  const demande = await tx.demandeRemboursement.findUnique({
    where: { demandeId },
    select: { commandeId: true, inscriptionId: true, statut: true, traiteLe: true, commande: { select: { modePaiement: true } } },
  })
  if (!demande || demande.statut === "REMBOURSEE") return false

  await verrouillerCommandeEtInscription(tx, demande.commandeId, demande.inscriptionId)

  const maintenant = new Date()
  await tx.demandeRemboursement.update({
    where: { demandeId },
    data: {
      statut: "REMBOURSEE",
      ...(stripeRefundId !== null && { stripeRefundId }),
      traiteLe: demande.traiteLe ?? maintenant,
    },
  })
  await libererInscriptionRemboursee(tx, demande.commandeId, demande.inscriptionId)
  // #146 : l'annulation d'une commande en versements libère toutes ses inscriptions.
  if (demande.commande.modePaiement === "VERSEMENTS_MENSUELS") {
    const autres = await tx.inscriptionEleve.findMany({
      where: { commandeId: demande.commandeId, statut: "CONFIRMEE" },
      select: { inscriptionId: true },
    })
    for (const { inscriptionId } of autres) {
      await tx.$queryRaw`SELECT 1 FROM "InscriptionEleve" WHERE "inscriptionId" = ${inscriptionId} FOR UPDATE`
      await libererInscriptionRemboursee(tx, demande.commandeId, inscriptionId)
    }
  }
  return true
}

// --- #148 : remboursement fait à la main dans le tableau de bord Stripe ---
// Le webhook charge.refunded ignore un remboursement sans metadata.demandeId :
// il ne peut pas savoir quelle inscription il vise. L'admin l'enregistre ici.

const STATUTS_COMMANDE_REMBOURSABLE = ["PAYEE", "EN_COURS_VERSEMENTS", "EN_RETARD"] as const

const schemaReferenceStripe = z
  .string()
  .trim()
  .transform((s) => (s === "" ? null : s))
  .pipe(z.string().regex(/^re_[A-Za-z0-9]+$/, "La référence Stripe doit commencer par « re_ ».").nullable())

export const schemaRemboursementManuel = z.object({
  inscriptionId: z.coerce.number({ error: "Inscription invalide." }).int("Inscription invalide.").positive("Inscription invalide."),
  montant: z
    .string({ error: "Le montant est obligatoire." })
    .transform((s, ctx) => {
      const cents = dollarsEnCents(s)
      if (cents === null || cents <= 0) {
        ctx.addIssue({ code: "custom", message: "Montant invalide (ex. 125,50)." })
        return z.NEVER
      }
      return cents
    }),
  motif: schemaMotif,
  referenceStripe: schemaReferenceStripe.optional().transform((r) => r ?? null),
})

export const schemaReferenceManuelle = z.object({
  referenceStripe: schemaReferenceStripe.optional().transform((r) => r ?? null),
})

function estReferenceDejaUtilisee(erreur: unknown): boolean {
  return erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === "P2002"
}

const MESSAGE_REFERENCE_UTILISEE = "Cette référence Stripe est déjà enregistrée pour un autre remboursement."
const MESSAGE_ECHEC_BASE = "Le remboursement n'a pas pu être enregistré. Rien n'a été modifié : réessayez."

// Commande trouvée par son numéro, avec ses inscriptions encore confirmées et
// le montant payé de chacune (snapshot RM-08, jamais le prix actuel du cours).
export async function lireCommandePourRemboursementManuel(numero: string) {
  const commande = await prisma.commande.findUnique({
    where: { numero },
    select: {
      commandeId: true,
      numero: true,
      statut: true,
      modePaiement: true,
      compte: { select: { prenom: true, nom: true, email: true } },
      inscriptions: {
        where: { statut: "CONFIRMEE" },
        orderBy: { inscriptionId: "asc" },
        select: {
          inscriptionId: true,
          nomCoursSnapshot: true,
          prixInscriptionCents: true,
          rabaisCents: true,
          tpsCents: true,
          tvqCents: true,
          eleve: { select: { prenom: true, nom: true } },
          demandesRemboursement: {
            where: { statut: { in: ["DEMANDEE", "APPROUVEE"] } },
            select: { demandeId: true },
          },
        },
      },
    },
  })
  if (!commande) return null
  return {
    ...commande,
    remboursable: (STATUTS_COMMANDE_REMBOURSABLE as readonly string[]).includes(commande.statut),
    inscriptions: commande.inscriptions.map(({ demandesRemboursement, ...i }) => ({
      inscriptionId: i.inscriptionId,
      nomCoursSnapshot: i.nomCoursSnapshot,
      eleve: i.eleve,
      montantPayeCents: montantPayeInscription(i),
      demandeEnCours: demandesRemboursement.length > 0,
    })),
  }
}

// Enregistre un remboursement fait dans Stripe pour une inscription sans
// demande : une DemandeRemboursement REMBOURSEE garde la trace (montant, motif
// de l'admin, référence re_…), puis la place est libérée. Tout est revérifié
// sous verrou. Les appelants vérifient le rôle ADMIN.
export async function enregistrerRemboursementManuel(entree: {
  inscriptionId: unknown
  montant: unknown
  motif: unknown
  referenceStripe?: unknown
}): Promise<ResultatTraitement> {
  const donnees = schemaRemboursementManuel.safeParse(entree)
  if (!donnees.success) {
    return { ok: false, message: donnees.error.issues[0]?.message ?? "Remboursement invalide." }
  }
  const { inscriptionId, montant: montantCents, motif, referenceStripe } = donnees.data

  try {
    return await prisma.$transaction(async (tx): Promise<ResultatTraitement> => {
      const lue = await tx.inscriptionEleve.findUnique({
        where: { inscriptionId },
        select: { commandeId: true },
      })
      if (!lue) return { ok: false, message: "Cette inscription est introuvable." }
      await verrouillerCommandeEtInscription(tx, lue.commandeId, inscriptionId)

      const inscription = await tx.inscriptionEleve.findUniqueOrThrow({
        where: { inscriptionId },
        select: {
          statut: true,
          commandeId: true,
          prixInscriptionCents: true,
          rabaisCents: true,
          tpsCents: true,
          tvqCents: true,
          commande: { select: { statut: true } },
          demandesRemboursement: {
            where: { statut: { in: ["DEMANDEE", "APPROUVEE"] } },
            select: { demandeId: true },
          },
        },
      })
      if (
        inscription.statut !== "CONFIRMEE" ||
        !(STATUTS_COMMANDE_REMBOURSABLE as readonly string[]).includes(inscription.commande.statut)
      ) {
        return { ok: false, message: "Cette inscription n'est plus active : rien à enregistrer." }
      }
      if (inscription.demandesRemboursement.length > 0) {
        return {
          ok: false,
          message:
            "Une demande du parent est déjà en cours pour cette inscription : traitez-la dans la liste des demandes.",
        }
      }
      const payeCents = montantPayeInscription(inscription)
      if (montantCents > payeCents) {
        return { ok: false, message: "Le montant dépasse le montant payé pour cette inscription." }
      }

      await tx.demandeRemboursement.create({
        data: {
          commandeId: inscription.commandeId,
          inscriptionId,
          motif,
          montantCents,
          statut: "REMBOURSEE",
          traiteLe: new Date(),
          stripeRefundId: referenceStripe,
        },
      })
      await libererInscriptionRemboursee(tx, inscription.commandeId, inscriptionId)
      return { ok: true, message: "Remboursement enregistré : la place est libérée." }
    })
  } catch (erreur) {
    if (estReferenceDejaUtilisee(erreur)) return { ok: false, message: MESSAGE_REFERENCE_UTILISEE }
    console.error(`Remboursement manuel de l'inscription ${inscriptionId} : transaction annulée`, erreur)
    return { ok: false, message: MESSAGE_ECHEC_BASE }
  }
}

// Demande DEMANDEE remboursée à la main dans Stripe (ex. commande sans
// PaymentIntent, que approuverDemande ne peut pas rembourser).
export async function marquerDemandeRembourseeManuellement(
  demandeId: number,
  entree: { referenceStripe?: unknown },
): Promise<ResultatTraitement> {
  const donnees = schemaReferenceManuelle.safeParse(entree)
  if (!donnees.success) {
    return { ok: false, message: donnees.error.issues[0]?.message ?? "Référence invalide." }
  }
  try {
    return await prisma.$transaction(async (tx): Promise<ResultatTraitement> => {
      const lue = await tx.demandeRemboursement.findUnique({
        where: { demandeId },
        select: { commandeId: true, inscriptionId: true },
      })
      if (!lue) return { ok: false, message: MESSAGE_DEJA_TRAITEE }
      await verrouillerCommandeEtInscription(tx, lue.commandeId, lue.inscriptionId)

      const demande = await tx.demandeRemboursement.findUniqueOrThrow({
        where: { demandeId },
        select: { statut: true, inscription: { select: { statut: true } } },
      })
      if (demande.statut !== "DEMANDEE" || demande.inscription.statut !== "CONFIRMEE") {
        return { ok: false, message: MESSAGE_DEJA_TRAITEE }
      }
      await marquerDemandeRemboursee(tx, demandeId, donnees.data.referenceStripe)
      return { ok: true, message: "Remboursement enregistré : la place est libérée." }
    })
  } catch (erreur) {
    if (estReferenceDejaUtilisee(erreur)) return { ok: false, message: MESSAGE_REFERENCE_UTILISEE }
    console.error(`Remboursement manuel de la demande ${demandeId} : transaction annulée`, erreur)
    return { ok: false, message: MESSAGE_ECHEC_BASE }
  }
}

// Identifiant de demande lu dans les métadonnées d'un remboursement Stripe.
// null : remboursement sans demande (ex. paiement tardif, remboursé d'office).
export function demandeIdDeMetadonnees(metadata: Record<string, string> | null | undefined): number | null {
  const id = Number(metadata?.demandeId)
  return Number.isInteger(id) && id > 0 ? id : null
}
