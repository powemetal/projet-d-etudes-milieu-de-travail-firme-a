import { z } from "zod"

const identifiant = (nom: string) =>
  z.coerce
    .number({ error: `${nom} invalide.` })
    .int(`${nom} invalide.`)
    .positive(`${nom} invalide.`)

export const schemaAjoutPanier = z.object({
  eleveId: identifiant("Élève"),
  coursId: identifiant("Cours"),
})

export const schemaRetraitPanier = z.object({
  inscriptionId: identifiant("Inscription"),
})

export type DonneesAjoutPanier = z.infer<typeof schemaAjoutPanier>
