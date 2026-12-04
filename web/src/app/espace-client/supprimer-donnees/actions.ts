"use server"

import { redirect } from "next/navigation"
import { schemaConfirmationAnonymisation } from "@/lib/anonymisation"
import { anonymiserCompte } from "@/lib/anonymisation.serveur"
import { obtenirCompteCourant } from "@/lib/compte.serveur"

export type EtatAnonymisation = { erreur?: string; termine?: boolean }

// US-16 (Loi 25) : le compte vient toujours de la session (auth), jamais du formulaire.
export async function demanderAnonymisation(
  _etat: EtatAnonymisation,
  donnees: FormData,
): Promise<EtatAnonymisation> {
  const compte = await obtenirCompteCourant()
  if (!compte) redirect("/connexion")

  const resultat = schemaConfirmationAnonymisation.safeParse({
    confirmation: donnees.get("confirmation") ?? "",
  })
  if (!resultat.success) {
    return { erreur: resultat.error.issues[0]?.message }
  }

  const r = await anonymiserCompte(compte.compteId, compte.clerkId)
  if (!r.ok) return { erreur: r.raison }
  // La déconnexion se fait dans le navigateur (le compte Clerk n'existe plus).
  return { termine: true }
}
