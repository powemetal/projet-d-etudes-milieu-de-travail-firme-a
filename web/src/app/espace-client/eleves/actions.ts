"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { obtenirCompteCourant } from "@/lib/compte.serveur"
import { prisma } from "@/lib/db"
import { schemaCreationEleve, schemaEleve } from "@/lib/validation/eleve"
import { erreursDe, type EtatFormulaire } from "@/lib/validation/etat-formulaire"

const INTROUVABLE: EtatFormulaire = { message: "Élève introuvable." }
const MESSAGE_INSCRIPTIONS =
  "Suppression refusée : cet élève a déjà été inscrit à un cours. Son profil est conservé pour l'historique des inscriptions."

// L'identifiant arrive en argument de la Server Action : il peut être forgé, on le valide.
const schemaEleveId = z.number().int().positive()

// Le compteId vient toujours du compte connecté, jamais du formulaire.
async function exigerCompteId(): Promise<number> {
  const compte = await obtenirCompteCourant()
  if (!compte) redirect("/connexion")
  return compte.compteId
}

export async function ajouterEleve(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const compteId = await exigerCompteId()
  const r = schemaCreationEleve.safeParse(Object.fromEntries(formData))
  if (!r.success) return erreursDe(r.error)

  const { prenom, nom, dateNaissance } = r.data
  await prisma.eleve.create({
    data: { compteId, prenom, nom, dateNaissance, consentementLe: new Date() },
  })
  revalidatePath("/espace-client")
  return {}
}

export async function modifierEleve(
  eleveId: number,
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const compteId = await exigerCompteId()
  if (!schemaEleveId.safeParse(eleveId).success) return INTROUVABLE
  const r = schemaEleve.safeParse(Object.fromEntries(formData))
  if (!r.success) return erreursDe(r.error)

  // Le filtre compteId empêche de modifier l'élève d'un autre parent.
  const { count } = await prisma.eleve.updateMany({
    where: { eleveId, compteId },
    data: r.data,
  })
  if (count === 0) return INTROUVABLE

  revalidatePath("/espace-client")
  return {}
}

export async function supprimerEleve(eleveId: number): Promise<EtatFormulaire> {
  const compteId = await exigerCompteId()
  if (!schemaEleveId.safeParse(eleveId).success) return INTROUVABLE

  const eleve = await prisma.eleve.findFirst({
    where: { eleveId, compteId },
    select: { _count: { select: { inscriptions: true } } },
  })
  if (!eleve) return INTROUVABLE
  if (eleve._count.inscriptions > 0) return { message: MESSAGE_INSCRIPTIONS }

  // Le filtre « aucune inscription » rend la suppression sûre même si une
  // inscription est créée entre la vérification et la suppression.
  const { count } = await prisma.eleve.deleteMany({
    where: { eleveId, compteId, inscriptions: { none: {} } },
  })
  if (count === 0) return { message: MESSAGE_INSCRIPTIONS }

  revalidatePath("/espace-client")
  return {}
}
