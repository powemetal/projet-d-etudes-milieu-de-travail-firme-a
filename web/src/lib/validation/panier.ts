import { z } from "zod"
import { versementsAdmissibles } from "@/lib/versements"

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

export const MESSAGE_VERSEMENTS_NON_ADMISSIBLES =
  "Le paiement en 3 versements est offert à partir de 500,00 $ avant taxes."

// Choix envoyé par le navigateur au passage à la caisse.
export const schemaCaisse = z.object({
  modePaiement: z.enum(["UNIQUE", "VERSEMENTS_MENSUELS"], { error: "Mode de paiement invalide." }),
})

// RM-04, revalidé côté serveur avec le montant relu en base : les versements
// sont refusés sous le seuil, même si le navigateur les demande.
export function schemaModePaiementPourCommande(sousTotalCents: number, rabaisCents: number) {
  return schemaCaisse.shape.modePaiement.refine(
    (mode) => mode === "UNIQUE" || versementsAdmissibles(sousTotalCents, rabaisCents),
    { error: MESSAGE_VERSEMENTS_NON_ADMISSIBLES },
  )
}
