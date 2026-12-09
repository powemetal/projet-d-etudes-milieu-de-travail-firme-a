"use server"

import { redirect } from "next/navigation"
import { schemaConfirmationAnonymisation } from "@/lib/anonymisation"
import { anonymiserCompte } from "@/lib/anonymisation.serveur"
import { obtenirCompteCourant } from "@/lib/compte.serveur"

export type EtatAnonymisation = { erreur?: string; termine?: boolean; accesNonFerme?: boolean }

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
  // #134 : si Clerk a échoué après l'anonymisation, le navigateur ferme quand même la session.
  if (!r.ok) return { erreur: r.raison, accesNonFerme: r.accesNonFerme }
  // La déconnexion se fait dans le navigateur (le compte Clerk n'existe plus).
  return { termine: true }
}
