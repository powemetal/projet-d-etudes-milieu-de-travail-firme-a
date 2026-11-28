import { z } from "zod"

const DATE_MINIMALE = "1900-01-01"

// Date du jour au format AAAA-MM-JJ (comparaison de chaînes ISO).
function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10)
}

const texte = (champ: string) =>
  z
    .string({ error: `Le ${champ} est obligatoire.` })
    .trim()
    .min(1, `Le ${champ} est obligatoire.`)
    .max(100, `Le ${champ} est trop long (100 caractères maximum).`)

export const schemaEleve = z.object({
  prenom: texte("prénom"),
  nom: texte("nom"),
  // Valeur d'un <input type="date"> : AAAA-MM-JJ.
  dateNaissance: z
    .iso.date("La date de naissance est invalide (format AAAA-MM-JJ).")
    .refine((d) => d >= DATE_MINIMALE, "La date de naissance doit être postérieure au 1er janvier 1900.")
    .refine((d) => d <= aujourdhui(), "La date de naissance ne peut pas être dans le futur.")
    .transform((d) => new Date(d)),
})

// ENF-05 : à la création, le parent doit cocher la case de consentement.
export const schemaCreationEleve = schemaEleve.extend({
  consentement: z.literal("on", "Vous devez consentir à la collecte de ces renseignements."),
})

// US-17 : profil élève du titulaire. Le prénom et le nom viennent du compte,
// seules la date de naissance et le consentement sont saisis.
export const schemaCreationTitulaire = schemaCreationEleve.pick({
  dateNaissance: true,
  consentement: true,
})

// Modification du titulaire : seule la date de naissance change.
export const schemaModificationTitulaire = schemaEleve.pick({ dateNaissance: true })

export type DonneesEleve = z.infer<typeof schemaEleve>
export type DonneesCreationEleve = z.infer<typeof schemaCreationEleve>
