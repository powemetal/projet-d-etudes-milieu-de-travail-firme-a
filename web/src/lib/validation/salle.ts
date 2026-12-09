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

// Inscriptions actives du cours le plus rempli d'une salle (#140).
export type CoursLePlusRempli = {
  libelle: string // « Jazz • Lundi 18h00 », comme dans Administration → Cours
  confirmees: number // payées
  enAttente: number // en attente de paiement, réservées 30 minutes (RM-02)
}

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`

// RM-01 (#140) : la salle doit pouvoir accueillir les inscriptions actives de
// chacun de ses cours. Le message nomme le cours en cause et sépare les
// inscriptions payées des réservations en attente : le maximum peut venir d'un
// autre cours que celui que l'admin regarde, et une réservation en attente
// compte même si elle n'est pas encore payée.
export function verifierCapaciteSalle(
  capacite: number,
  cours: CoursLePlusRempli | null,
): string | null {
  if (!cours) return null
  const total = cours.confirmees + cours.enAttente
  if (capacite >= total) return null

  const detail = [
    cours.confirmees > 0 ? pluriel(cours.confirmees, "payée") : null,
    cours.enAttente > 0
      ? `${cours.enAttente} en attente de paiement, réservée${cours.enAttente > 1 ? "s" : ""} 30 minutes`
      : null,
  ]
    .filter(Boolean)
    .join(", ")
  return `La capacité (${capacite}) est inférieure aux inscriptions du cours ${cours.libelle} (${total} : ${detail}).`
}
