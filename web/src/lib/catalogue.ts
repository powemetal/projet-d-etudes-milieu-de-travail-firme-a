const formatArgent = new Intl.NumberFormat("fr-CA", {
  style: "currency",
  currency: "CAD",
})

// Les prix sont stockés en cents.
export function formaterPrix(cents: number): string {
  return formatArgent.format(cents / 100)
}

// Les heures sont stockées en @db.Time : seule la partie UTC compte.
export function formaterHeure(heure: Date): string {
  const h = String(heure.getUTCHours()).padStart(2, "0")
  const m = String(heure.getUTCMinutes()).padStart(2, "0")
  return `${h} h ${m}`
}

const JOURS: Record<string, string> = {
  LUNDI: "Lundi",
  MARDI: "Mardi",
  MERCREDI: "Mercredi",
  JEUDI: "Jeudi",
  VENDREDI: "Vendredi",
  SAMEDI: "Samedi",
  DIMANCHE: "Dimanche",
}

export function formaterJour(jour: string): string {
  return JOURS[jour] ?? jour
}

// Seuil d'admissibilité aux versements mensuels : 500 $.
export const SEUIL_VERSEMENTS_CENTS = 50000

export function admissibleVersements(prixCents: number): boolean {
  return prixCents >= SEUIL_VERSEMENTS_CENTS
}

// Retourne la discipline demandée seulement si elle existe dans la liste.
export function disciplineValide(
  demandee: string | string[] | undefined,
  disciplines: string[],
): string | null {
  return typeof demandee === "string" && disciplines.includes(demandee)
    ? demandee
    : null
}

// Format compact des cards du catalogue : « 19h00 ».
export function formaterHeureCourte(heure: Date): string {
  const h = String(heure.getUTCHours())
  const m = String(heure.getUTCMinutes()).padStart(2, "0")
  return `${h}h${m}`
}

// Format compact des cards du catalogue : « 120$ », ou « 120,50$ » s'il y a des cents.
export function formaterPrixCourt(cents: number): string {
  const dollars = Math.trunc(cents / 100)
  const reste = Math.abs(cents % 100)
  return reste === 0 ? `${dollars}$` : `${dollars},${String(reste).padStart(2, "0")}$`
}

// Format compact avec cents du panier : « 85,00$ ».
export function formaterMontant(cents: number): string {
  const signe = cents < 0 ? "-" : ""
  const absolu = Math.abs(cents)
  return `${signe}${Math.trunc(absolu / 100)},${String(absolu % 100).padStart(2, "0")}$`
}

// Image affichée quand un cours n'a pas d'image (champ vide).
export const IMAGE_COURS_DEFAUT = "/images/cours/card-defaut.jpeg"

export function imageCours(image: string | null | undefined): string {
  return image?.trim() || IMAGE_COURS_DEFAUT
}

const SAISONS_AFFICHEES: Record<string, string> = {
  HIVER: "Hiver",
  PRINTEMPS: "Printemps",
  ETE: "Été",
  AUTOMNE: "Automne",
}

export function formaterSaison(saison: string): string {
  return SAISONS_AFFICHEES[saison] ?? saison
}

// Les dates de session sont stockées en @db.Date (minuit UTC) : affichage en UTC.
const formatDateSession = new Intl.DateTimeFormat("fr-CA", { dateStyle: "long", timeZone: "UTC" })

export function formaterDateSession(date: Date): string {
  return formatDateSession.format(date)
}
