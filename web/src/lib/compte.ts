import { z } from "zod"

export const schemaProfil = z.object({
  prenom: z.string().trim().min(1, "Le prénom est obligatoire.").max(100),
  nom: z.string().trim().min(1, "Le nom est obligatoire.").max(100),
  telephone: z
    .string()
    .trim()
    .regex(/^[0-9+().\s-]{7,20}$/, "Numéro de téléphone invalide."),
})

export type Profil = z.infer<typeof schemaProfil>

// Le profil est complet quand les informations demandées après la première connexion sont remplies.
export function profilComplet(compte: {
  prenom: string
  nom: string
  telephone: string | null
}): boolean {
  return schemaProfil.safeParse(compte).success
}
