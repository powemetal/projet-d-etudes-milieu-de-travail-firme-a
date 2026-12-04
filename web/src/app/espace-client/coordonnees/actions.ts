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
    contactUrgenceNom: donnees.get("contactUrgenceNom"),
    contactUrgenceTelephone: donnees.get("contactUrgenceTelephone"),
    contactUrgenceLien: donnees.get("contactUrgenceLien"),
  })
  if (!resultat.success) {
    return { erreurs: resultat.error.flatten().fieldErrors }
  }

  // US-17 : le profil élève du titulaire garde le prénom et le nom du compte.
  const { prenom, nom } = resultat.data
  await prisma.$transaction([
    prisma.compteUtilisateur.update({
      where: { compteId: compte.compteId },
      data: resultat.data,
    }),
    prisma.eleve.updateMany({
      where: { compteId: compte.compteId, estTitulaire: true },
      data: { prenom, nom },
    }),
  ])
  revalidatePath("/espace-client")
  redirect("/espace-client")
}
