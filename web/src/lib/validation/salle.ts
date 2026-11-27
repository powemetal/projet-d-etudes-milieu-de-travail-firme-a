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
