import { z } from "zod"

// #141 : un identifiant passé en argument d'une Server Action (souvent par
// `action.bind(null, id)`) peut être forgé dans le navigateur. On le valide
// avant toute requête : texte, décimal, 0, négatif ou trop grand pour une
// colonne Int de PostgreSQL donnent un message au lieu d'une erreur Prisma (500).
export const schemaIdentifiant = z.coerce
  .number()
  .int()
  .positive()
  .max(2_147_483_647)

export const MESSAGE_IDENTIFIANT_INVALIDE = "Identifiant invalide."

// L'identifiant validé, ou null s'il est invalide.
export function lireIdentifiant(valeur: unknown): number | null {
  const r = schemaIdentifiant.safeParse(valeur)
  return r.success ? r.data : null
}
