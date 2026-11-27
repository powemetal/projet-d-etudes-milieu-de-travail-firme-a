import { z } from "zod"

export const JOURS = [
  "LUNDI",
  "MARDI",
  "MERCREDI",
  "JEUDI",
  "VENDREDI",
  "SAMEDI",
  "DIMANCHE",
] as const
export const SAISONS = ["HIVER", "PRINTEMPS", "ETE", "AUTOMNE"] as const

// Convertit un prix saisi en dollars (« 45 », « 45,5 », « 45.50 ») en cents, sans float.
export function dollarsEnCents(saisie: string): number | null {
  const m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(saisie.trim())
  if (!m) return null
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || 0)
}

export function centsEnDollars(cents: number): string {
  return (cents / 100).toFixed(2)
}

const entierPositif = (message: string) =>
  z.coerce
    .number({ error: message })
    .int(message)
    .positive(message)

export const schemaCours = z.object({
  nom: z.string().trim().min(1, "Le nom est obligatoire."),
  discipline: z.string().trim().min(1, "La discipline est obligatoire."),
  description: z.string().trim().min(1, "La description est obligatoire."),
  image: z
    .string()
    .trim()
    .min(1, "L'image est obligatoire.")
    .refine(
      (v) => v.startsWith("/") || z.url().safeParse(v).success,
      "L'image doit être une URL valide (ou un chemin commençant par /).",
    ),
  jourSemaine: z.enum(JOURS, "Jour invalide."),
  heureDebut: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "L'heure doit être au format HH:MM."),
  dureeMinutes: entierPositif("La durée doit être un entier positif (minutes)."),
  nombreCours: entierPositif("Le nombre de cours doit être un entier positif."),
  capacite: entierPositif("La capacité doit être un entier supérieur à 0."),
  prix: z
    .string()
    .transform((v, ctx) => {
      const cents = dollarsEnCents(v)
      if (cents === null || cents <= 0) {
        ctx.addIssue({ code: "custom", message: "Le prix doit être un montant positif (ex. 45,50)." })
        return z.NEVER
      }
      return cents
    }),
  session: z.enum(SAISONS, "Saison invalide."),
  annee: z.coerce
    .number({ error: "L'année est invalide." })
    .int("L'année est invalide.")
    .min(2000, "L'année est invalide.")
    .max(2100, "L'année est invalide."),
  dateDebutSession: z.iso.date("La date de début est invalide."),
  salleId: entierPositif("La salle est obligatoire."),
  professeurId: entierPositif("Le professeur est obligatoire."),
})

export type DonneesCours = z.infer<typeof schemaCours>

// RM-01 : la capacité du cours ne dépasse pas celle de la salle.
// Modification : elle ne peut pas passer sous les inscriptions actives.
export function verifierCapacite(
  capacite: number,
  capaciteSalle: number,
  inscriptionsActives = 0,
): string | null {
  if (capacite > capaciteSalle) {
    return `La capacité (${capacite}) dépasse celle de la salle (${capaciteSalle}).`
  }
  if (capacite < inscriptionsActives) {
    return `La capacité (${capacite}) est inférieure au nombre d'inscriptions actives (${inscriptionsActives}).`
  }
  return null
}
