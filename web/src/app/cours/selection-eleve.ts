// Choix de l'enfant à inscrire depuis le catalogue (#64). L'identifiant vient de
// l'URL (?eleve=) : on ne retient que les élèves du compte connecté, sinon le premier.
export function choisirEleve<T extends { eleveId: number }>(
  eleves: T[],
  demande: string | string[] | undefined,
): T | null {
  const valeur = Array.isArray(demande) ? demande[0] : demande
  const id = Number(valeur)
  return eleves.find((e) => e.eleveId === id) ?? eleves[0] ?? null
}

// Lien du catalogue en conservant le filtre de discipline et l'enfant choisi.
export function lienCatalogue(discipline: string | null, eleveId: number | null): string {
  const params = new URLSearchParams()
  if (discipline) params.set("discipline", discipline)
  if (eleveId) params.set("eleve", String(eleveId))
  const requete = params.toString()
  return requete ? `/cours?${requete}` : "/cours"
}
