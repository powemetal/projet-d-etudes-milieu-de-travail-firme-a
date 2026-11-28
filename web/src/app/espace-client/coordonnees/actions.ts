"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { schemaProfil } from "@/lib/compte"
import { obtenirCompteCourant } from "@/lib/compte.serveur"

export type EtatProfil = { erreurs?: Record<string, string[] | undefined> }

export async function enregistrerProfil(
  _etat: EtatProfil,
  donnees: FormData,
): Promise<EtatProfil> {
  const compte = await obtenirCompteCourant()
  if (!compte) redirect("/connexion")

  const resultat = schemaProfil.safeParse({
    prenom: donnees.get("prenom"),
    nom: donnees.get("nom"),
    telephone: donnees.get("telephone"),
  })
  if (!resultat.success) {
    return { erreurs: resultat.error.flatten().fieldErrors }
  }

  await prisma.compteUtilisateur.update({
    where: { compteId: compte.compteId },
    data: resultat.data,
  })
  revalidatePath("/espace-client")
  redirect("/espace-client")
}
