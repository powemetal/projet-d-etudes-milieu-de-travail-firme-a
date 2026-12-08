import { z } from "zod"

export const schemaSalle = z.object({
  nom: z
    .string()
    .trim()
    .min(1, "Le nom est obligatoire.")
    .max(100, "Le nom est trop long (100 caractères maximum)."),
  capacite: z.coerce
    .number({ error: "La capacité doit être un nombre." })
    .int("La capacité doit être un nombre entier.")
    .positive("La capacité doit être supérieure à 0."),
})

export type DonneesSalle = z.infer<typeof schemaSalle>

// RM-01 (#140) : la salle doit pouvoir accueillir les inscriptions actives de
// chacun de ses cours. `inscriptionsMax` est le plus grand nombre d'inscriptions
// actives parmi les cours de la salle (0 si elle n'en a pas).
export function verifierCapaciteSalle(
  capacite: number,
  inscriptionsMax: number,
): string | null {
  if (capacite < inscriptionsMax) {
    return `La capacité (${capacite}) est inférieure aux inscriptions actives d'un cours de cette salle (${inscriptionsMax}).`
  }
  return null
}
