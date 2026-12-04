import { z } from "zod"

// Même format pour le téléphone du titulaire et celui du contact d'urgence.
const REGEX_TELEPHONE = /^[0-9+().\s-]{7,20}$/
const MESSAGE_TELEPHONE = "Numéro de téléphone invalide."

// Champ texte facultatif : une saisie vide (ou absente) devient null en base.
function champFacultatif(schema: z.ZodString) {
  return z.preprocess(
    (v) => (v == null || (typeof v === "string" && v.trim() === "") ? null : v),
    schema.nullable().optional(),
  )
}

export const schemaProfil = z
  .object({
    prenom: z.string().trim().min(1, "Le prénom est obligatoire.").max(100),
    nom: z.string().trim().min(1, "Le nom est obligatoire.").max(100),
    telephone: z.string().trim().regex(REGEX_TELEPHONE, MESSAGE_TELEPHONE),
    // #108 — Loi 25 : finalité = joindre quelqu'un en cas d'urgence pendant un cours.
    contactUrgenceNom: champFacultatif(z.string().trim().max(100, "100 caractères au maximum.")),
    contactUrgenceTelephone: champFacultatif(
      z.string().trim().regex(REGEX_TELEPHONE, MESSAGE_TELEPHONE),
    ),
    contactUrgenceLien: champFacultatif(z.string().trim().max(50, "50 caractères au maximum.")),
  })
  .superRefine((p, ctx) => {
    // Facultatif en groupe : dès qu'un champ est rempli, il faut au moins un nom et un téléphone.
    if (!p.contactUrgenceNom && !p.contactUrgenceTelephone && !p.contactUrgenceLien) return
    if (!p.contactUrgenceNom) {
      ctx.addIssue({
        code: "custom",
        path: ["contactUrgenceNom"],
        message: "Le nom du contact est obligatoire.",
      })
    }
    if (!p.contactUrgenceTelephone) {
      ctx.addIssue({
        code: "custom",
        path: ["contactUrgenceTelephone"],
        message: "Le téléphone du contact est obligatoire.",
      })
    }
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
