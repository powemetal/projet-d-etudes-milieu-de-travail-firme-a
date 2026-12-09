// Âge des élèves (#139). Fonctions pures : la date de référence est injectable
// pour les tests. Les dates de naissance sont stockées en @db.Date (minuit UTC).

export const AGE_MAJORITE = 18

// Date du jour au Québec, au format AAAA-MM-JJ (le fuseau du serveur peut être UTC).
function dateDuJourQuebec(reference: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(reference)
}

// Vrai à partir du jour des 18 ans. Sans date de naissance (profil du titulaire,
// US-17), retourne false : le titulaire est traité à part par l'appelant.
// Né un 29 février : majeur le 1er mars des années non bissextiles.
export function estAdulte(
  dateNaissance: Date | null | undefined,
  reference: Date = new Date(),
): boolean {
  if (!dateNaissance) return false
  const iso = dateNaissance.toISOString().slice(0, 10)
  const anniversaireMajorite = `${Number(iso.slice(0, 4)) + AGE_MAJORITE}${iso.slice(4)}`
  return anniversaireMajorite <= dateDuJourQuebec(reference)
}
