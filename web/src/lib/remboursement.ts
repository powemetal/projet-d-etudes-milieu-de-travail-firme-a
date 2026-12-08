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
