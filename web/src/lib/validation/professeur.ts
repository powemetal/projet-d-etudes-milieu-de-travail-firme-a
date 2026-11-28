import { z } from "zod"

export const schemaCourrielProfesseur = z.object({
  courriel: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Le courriel n'est pas valide.")),
})
