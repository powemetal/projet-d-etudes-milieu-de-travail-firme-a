import { z } from "zod"
import type { StatutRemboursement } from "@/generated/prisma/enums"
import { prisma } from "@/lib/db"
import {
  evaluerAnnulationVersements,
  evaluerDemande,
  type CommandePourAnnulation,
  type EtatAnnulation,
  type EtatDemande,
} from "@/lib/remboursement"
import { STATUTS_COMMANDE_HISTORIQUE } from "@/lib/statut-commande"

// US-11 (#76) : demande de remboursement du parent pour une inscription.
// Le compteId vient toujours d'exigerClient(), jamais du navigateur (ENF-03) :
// l'inscription d'un autre compte est introuvable.

const STATUTS_DEMANDE_ACTIVE: StatutRemboursement[] = ["DEMANDEE", "APPROUVEE"]

export const MESSAGE_INTROUVABLE = "Cette inscription est introuvable."
export const MESSAGE_COMMANDE_INTROUVABLE = "Cette commande est introuvable."

// #50 : motif en texte libre, nettoyé (caractères de contrôle retirés, sauf les
// sauts de ligne), de 5 à 500 caractères. Réutilisé par l'admin (#148).
export const schemaMotif = z
  .string({ error: "Le motif est obligatoire." })
  .transform((s) => s.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").trim())
  .pipe(
    z
      .string()
      .min(5, "Le motif doit contenir au moins 5 caractères.")
      .max(500, "Le motif doit contenir au plus 500 caractères."),
  )

export const schemaDemande = z.object({
  inscriptionId: z.coerce.number({ error: "Inscription invalide." }).int("Inscription invalide.").positive("Inscription invalide."),
  motif: schemaMotif,
})

export type DemandeAffichee = {
  demandeId: number
  statut: StatutRemboursement
  montantCents: number
  demandeLe: Date
}

export type RemboursementInscription = {
  etat: EtatDemande
  demandes: DemandeAffichee[]
}

const selectionInscription = {
  statut: true,
  prixInscriptionCents: true,
  rabaisCents: true,
  tpsCents: true,
  tvqCents: true,
  commandeId: true,
  commande: { select: { statut: true, modePaiement: true } },
  cours: { select: { dateDebutSession: true } },
  demandesRemboursement: {
    orderBy: { demandeLe: "desc" },
    select: { demandeId: true, statut: true, montantCents: true, demandeLe: true },
  },
} as const

function versInscriptionPourDemande<
  T extends { demandesRemboursement: { statut: StatutRemboursement }[] },
>(i: T) {
  return {
    ...i,
    demandesActives: i.demandesRemboursement.filter((d) => STATUTS_DEMANDE_ACTIVE.includes(d.statut))
      .length,
  }
}

// « Mes commandes » : état de la demande et demandes passées de chaque
// inscription du compte, indexés par inscriptionId.
export async function lireRemboursementsDuCompte(
  compteId: number,
  maintenant = new Date(),
): Promise<Record<number, RemboursementInscription>> {
  const inscriptions = await prisma.inscriptionEleve.findMany({
    where: { commande: { compteId, statut: { in: STATUTS_COMMANDE_HISTORIQUE } } },
    select: { inscriptionId: true, ...selectionInscription },
  })
  return Object.fromEntries(
    inscriptions.map((i) => [
      i.inscriptionId,
      {
        etat: evaluerDemande(versInscriptionPourDemande(i), maintenant),
        demandes: i.demandesRemboursement,
      },
    ]),
  )
}

export type ResultatDemande =
  | { ok: true; demandeId: number; montantCents: number }
  | { ok: false; message: string }

// --- #146, RM-06 : demande d'annulation d'une commande en versements ---

export const schemaDemandeVersements = z.object({
  commandeId: z.coerce.number({ error: "Commande invalide." }).int("Commande invalide.").positive("Commande invalide."),
  motif: schemaMotif,
})

const selectionCommandeVersements = {
  commandeId: true,
  statut: true,
  modePaiement: true,
  totalCents: true,
  paiements: { where: { statut: "PAYE" }, select: { montantCents: true } },
  inscriptions: {
    orderBy: { inscriptionId: "asc" },
    select: {
      inscriptionId: true,
      statut: true,
      prixInscriptionCents: true,
      rabaisCents: true,
      tpsCents: true,
      tvqCents: true,
      cours: { select: { dateDebutSession: true } },
    },
  },
  demandesRemboursement: {
    orderBy: { demandeLe: "desc" },
    select: { demandeId: true, statut: true, montantCents: true, demandeLe: true },
  },
} as const

function versCommandePourAnnulation(c: {
  statut: string
  modePaiement: string
  totalCents: number
  paiements: { montantCents: number }[]
  inscriptions: CommandePourAnnulation["inscriptions"]
  demandesRemboursement: { statut: StatutRemboursement }[]
}): CommandePourAnnulation {
  return {
    statut: c.statut,
    modePaiement: c.modePaiement,
    totalCents: c.totalCents,
    verseCents: c.paiements.reduce((somme, p) => somme + p.montantCents, 0),
    inscriptions: c.inscriptions,
    demandesActives: c.demandesRemboursement.filter((d) => STATUTS_DEMANDE_ACTIVE.includes(d.statut)).length,
  }
}

export type AnnulationVersements = {
  etat: EtatAnnulation
  demandes: DemandeAffichee[]
}

// « Mes commandes » : état de la demande d'annulation de chaque commande en
// versements du compte, indexé par commandeId.
export async function lireAnnulationsVersementsDuCompte(
  compteId: number,
  maintenant = new Date(),
): Promise<Record<number, AnnulationVersements>> {
  const commandes = await prisma.commande.findMany({
    where: { compteId, modePaiement: "VERSEMENTS_MENSUELS", statut: { in: STATUTS_COMMANDE_HISTORIQUE } },
    select: selectionCommandeVersements,
  })
  return Object.fromEntries(
    commandes.map((c) => [
      c.commandeId,
      { etat: evaluerAnnulationVersements(versCommandePourAnnulation(c), maintenant), demandes: c.demandesRemboursement },
    ]),
  )
}

// Crée une seule demande DEMANDEE pour la commande, rattachée à sa première
// inscription active. Reverrouillée comme demanderRemboursement : commande
// puis inscription (même ordre que les webhooks). L'abonnement Stripe n'est
// pas touché avant l'approbation par un ADMIN (RM-06).
export async function demanderAnnulationVersements(
  compteId: number,
  entree: { commandeId: unknown; motif: unknown },
  maintenant = new Date(),
): Promise<ResultatDemande> {
  const donnees = schemaDemandeVersements.safeParse(entree)
  if (!donnees.success) {
    return { ok: false, message: donnees.error.issues[0]?.message ?? "Demande invalide." }
  }
  const { commandeId, motif } = donnees.data

  return prisma.$transaction(async (tx) => {
    const lignes = await tx.$queryRaw<{ commandeId: number }[]>`SELECT "commandeId" FROM "Commande"
      WHERE "commandeId" = ${commandeId} AND "compteId" = ${compteId} FOR UPDATE`
    if (lignes.length === 0) return { ok: false, message: MESSAGE_COMMANDE_INTROUVABLE }
    await tx.$queryRaw`SELECT 1 FROM "InscriptionEleve" WHERE "commandeId" = ${commandeId} FOR UPDATE`

    const commande = await tx.commande.findFirst({
      where: { commandeId, compteId },
      select: selectionCommandeVersements,
    })
    if (!commande) return { ok: false, message: MESSAGE_COMMANDE_INTROUVABLE }

    const etat = evaluerAnnulationVersements(versCommandePourAnnulation(commande), maintenant)
    if (!etat.possible) return { ok: false, message: etat.message }

    const ancre = commande.inscriptions.find((i) => i.statut === "CONFIRMEE")
    if (!ancre) return { ok: false, message: MESSAGE_COMMANDE_INTROUVABLE }
    const demande = await tx.demandeRemboursement.create({
      data: { commandeId, inscriptionId: ancre.inscriptionId, motif, montantCents: etat.montantCents, statut: "DEMANDEE" },
      select: { demandeId: true, montantCents: true },
    })
    return { ok: true, ...demande }
  })
}

// Crée la demande DEMANDEE. Toutes les conditions sont revérifiées dans la
// transaction, après le verrou de l'inscription : deux clics simultanés ne
// peuvent pas créer deux demandes. RM-07 est calculé avec l'heure du serveur.
export async function demanderRemboursement(
  compteId: number,
  entree: { inscriptionId: unknown; motif: unknown },
  maintenant = new Date(),
): Promise<ResultatDemande> {
  const donnees = schemaDemande.safeParse(entree)
  if (!donnees.success) {
    return { ok: false, message: donnees.error.issues[0]?.message ?? "Demande invalide." }
  }
  const { inscriptionId, motif } = donnees.data

  return prisma.$transaction(async (tx) => {
    // Verrou posé seulement si l'inscription appartient au compte connecté.
    await tx.$queryRaw`SELECT 1 FROM "InscriptionEleve" i
      JOIN "Commande" c ON c."commandeId" = i."commandeId"
      WHERE i."inscriptionId" = ${inscriptionId} AND c."compteId" = ${compteId}
      FOR UPDATE OF i`

    const inscription = await tx.inscriptionEleve.findFirst({
      where: { inscriptionId, commande: { compteId } },
      select: selectionInscription,
    })
    if (!inscription) return { ok: false, message: MESSAGE_INTROUVABLE }

    const etat = evaluerDemande(versInscriptionPourDemande(inscription), maintenant)
    if (!etat.possible) return { ok: false, message: etat.message }

    const demande = await tx.demandeRemboursement.create({
      data: {
        commandeId: inscription.commandeId,
        inscriptionId,
        motif,
        montantCents: etat.montantCents,
        statut: "DEMANDEE",
      },
      select: { demandeId: true, montantCents: true },
    })
    return { ok: true, ...demande }
  })
}
