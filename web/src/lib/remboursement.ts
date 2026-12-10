// Calcul du remboursement d'une inscription (RM-07, #75). Fonctions pures,
// montants en cents entiers (RM-11). Toujours appelé côté serveur avec les
// montants lus en base (RM-09).

export const MESSAGE_DELAI_DEPASSE =
  "Le délai de remboursement de 14 jours après le début de la session est dépassé"

export type ResultatRemboursement =
  | { admissible: true; taux: 100 | 85; montantCents: number }
  | { admissible: false; message: string }

// Jour du calendrier à Montréal (même fuseau que America/Montreal; heure.ts
// utilise aussi America/Toronto). Le serveur peut tourner en UTC (Vercel).
const formatJourMontreal = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

const MS_PAR_JOUR = 24 * 60 * 60 * 1000

// Numéro de jour (jours depuis 1970-01-01) de la date AAAA-MM-JJ.
function numeroJour(aaaaMmJj: string): number {
  return Date.parse(`${aaaaMmJj}T00:00:00.000Z`) / MS_PAR_JOUR
}

// Écart en jours du calendrier : jour de la demande (à Montréal) − jour de début.
// `dateDebutSession` est une colonne @db.Date : Prisma la rend à minuit UTC, donc
// on lit son jour en UTC. La convertir à Montréal la ferait reculer d'un jour.
export function ecartJours(dateDebutSession: Date, dateDemande: Date): number {
  const jourDebut = numeroJour(dateDebutSession.toISOString().slice(0, 10))
  const jourDemande = numeroJour(formatJourMontreal.format(dateDemande))
  return jourDemande - jourDebut
}

// RM-07 : 100 % jusqu'à 7 jours avant le début; 85 % du jour −6 au jour +14;
// refus à partir du jour +15.
export function calculerRemboursement(
  montantPayeCents: number,
  dateDebutSession: Date,
  dateDemande: Date,
): ResultatRemboursement {
  if (!Number.isInteger(montantPayeCents) || montantPayeCents < 0) {
    throw new Error("Le montant payé doit être un entier positif en cents.")
  }
  const ecart = ecartJours(dateDebutSession, dateDemande)
  if (ecart <= -7) {
    return { admissible: true, taux: 100, montantCents: montantPayeCents }
  }
  if (ecart <= 14) {
    return {
      admissible: true,
      taux: 85,
      montantCents: Math.round((montantPayeCents * 85) / 100),
    }
  }
  return { admissible: false, message: MESSAGE_DELAI_DEPASSE }
}

// Montant payé pour une inscription, à partir de son snapshot RM-08 (mêmes
// parts que calculerFacture dans facture.ts : prix − rabais + TPS + TVQ). La
// somme sur les inscriptions d'une commande égale commande.totalCents.
export function montantPayeInscription(i: {
  prixInscriptionCents: number
  rabaisCents: number
  tpsCents: number
  tvqCents: number
}): number {
  return i.prixInscriptionCents - i.rabaisCents + i.tpsCents + i.tvqCents
}

// --- US-11 (#76) : une inscription peut-elle faire l'objet d'une demande ? ---

export const MESSAGE_VERSEMENTS =
  "Pour une commande payée en versements, contactez le secrétariat pour demander un remboursement."
export const MESSAGE_DEJA_DEMANDEE =
  "Une demande de remboursement est déjà en cours pour cette inscription."
export const MESSAGE_NON_REMBOURSABLE =
  "Cette inscription ne peut pas faire l'objet d'une demande de remboursement en ligne."

export type InscriptionPourDemande = {
  statut: string
  prixInscriptionCents: number
  rabaisCents: number
  tpsCents: number
  tvqCents: number
  commande: { statut: string; modePaiement: string }
  cours: { dateDebutSession: Date }
  // Demandes DEMANDEE ou APPROUVEE sur cette inscription.
  demandesActives: number
}

export type EtatDemande =
  | { possible: true; taux: 100 | 85; montantCents: number }
  | {
      possible: false
      raison: "VERSEMENTS" | "NON_REMBOURSABLE" | "DEJA_DEMANDEE" | "DELAI"
      message: string
    }

// Décision du 8 déc. : demande en ligne seulement pour une commande payée en
// une fois (UNIQUE). Même fonction pour l'affichage et pour la server action.
export function evaluerDemande(i: InscriptionPourDemande, maintenant: Date): EtatDemande {
  if (i.commande.modePaiement !== "UNIQUE") {
    return { possible: false, raison: "VERSEMENTS", message: MESSAGE_VERSEMENTS }
  }
  if (i.statut !== "CONFIRMEE" || i.commande.statut !== "PAYEE") {
    return { possible: false, raison: "NON_REMBOURSABLE", message: MESSAGE_NON_REMBOURSABLE }
  }
  if (i.demandesActives > 0) {
    return { possible: false, raison: "DEJA_DEMANDEE", message: MESSAGE_DEJA_DEMANDEE }
  }
  const r = calculerRemboursement(montantPayeInscription(i), i.cours.dateDebutSession, maintenant)
  if (!r.admissible) return { possible: false, raison: "DELAI", message: r.message }
  return { possible: true, taux: r.taux, montantCents: r.montantCents }
}

// --- #146, RM-06 : demande d'annulation d'une commande en versements ---
// Une seule demande par commande (elle arrête l'abonnement Stripe, donc toutes
// les inscriptions). RM-07 est appliqué à chaque inscription sur sa part des
// versements déjà payés (au prorata du total de la commande).

export const MESSAGE_ANNULATION_NON_POSSIBLE =
  "Cette commande ne peut pas faire l'objet d'une demande d'annulation en ligne."

export type CommandePourAnnulation = {
  statut: string
  modePaiement: string
  totalCents: number
  // Somme des versements déjà payés (statut PAYE).
  verseCents: number
  inscriptions: {
    statut: string
    prixInscriptionCents: number
    rabaisCents: number
    tpsCents: number
    tvqCents: number
    cours: { dateDebutSession: Date }
  }[]
  // Demandes DEMANDEE ou APPROUVEE sur cette commande.
  demandesActives: number
}

export type EtatAnnulation =
  | { possible: true; montantCents: number; nbInscriptions: number }
  | { possible: false; raison: "NON_REMBOURSABLE" | "DEJA_DEMANDEE" | "DELAI"; message: string }

export function evaluerAnnulationVersements(c: CommandePourAnnulation, maintenant: Date): EtatAnnulation {
  const actives = c.inscriptions.filter((i) => i.statut === "CONFIRMEE")
  if (
    c.modePaiement !== "VERSEMENTS_MENSUELS" ||
    !["EN_COURS_VERSEMENTS", "EN_RETARD"].includes(c.statut) ||
    actives.length === 0 ||
    c.totalCents <= 0
  ) {
    return { possible: false, raison: "NON_REMBOURSABLE", message: MESSAGE_ANNULATION_NON_POSSIBLE }
  }
  if (c.demandesActives > 0) {
    return { possible: false, raison: "DEJA_DEMANDEE", message: MESSAGE_DEJA_DEMANDEE }
  }
  let montantCents = 0
  for (const i of actives) {
    const partVerseeCents = Math.round((montantPayeInscription(i) * c.verseCents) / c.totalCents)
    const r = calculerRemboursement(partVerseeCents, i.cours.dateDebutSession, maintenant)
    if (r.admissible) montantCents += r.montantCents
  }
  // Les arrondis par inscription peuvent dépasser d'un cent ce qui a été versé.
  montantCents = Math.min(montantCents, c.verseCents)
  if (montantCents <= 0) {
    return { possible: false, raison: "DELAI", message: MESSAGE_DELAI_DEPASSE }
  }
  return { possible: true, montantCents, nbInscriptions: actives.length }
}

// Répartit un remboursement sur les versements payés, du plus récent au plus
// ancien, sans jamais dépasser le montant de chacun.
export function repartirSurVersements(
  montantCents: number,
  versements: { paiementId: number; montantCents: number; dateEcheance: Date }[],
): { paiementId: number; montantCents: number }[] {
  let reste = montantCents
  const parts: { paiementId: number; montantCents: number }[] = []
  const recents = [...versements].sort((a, b) => b.dateEcheance.getTime() - a.dateEcheance.getTime())
  for (const v of recents) {
    if (reste <= 0) break
    const part = Math.min(reste, v.montantCents)
    if (part > 0) parts.push({ paiementId: v.paiementId, montantCents: part })
    reste -= part
  }
  return parts
}

export function libelleStatutDemande(statut: string): string {
  switch (statut) {
    case "DEMANDEE":
      return "Demandée"
    case "APPROUVEE":
      return "Approuvée"
    case "REFUSEE":
      return "Refusée"
    case "REMBOURSEE":
      return "Remboursée"
    default:
      return statut
  }
}
