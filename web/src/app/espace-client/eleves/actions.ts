"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { obtenirCompteCourant } from "@/lib/compte.serveur"
import { prisma } from "@/lib/db"
import {
  schemaCreationEleve,
  schemaCreationTitulaire,
  schemaEleve,
} from "@/lib/validation/eleve"
import { erreursDe, type EtatFormulaire } from "@/lib/validation/etat-formulaire"

const INTROUVABLE: EtatFormulaire = { message: "Élève introuvable." }
const DEJA_TITULAIRE: EtatFormulaire = { message: "Votre profil d'élève existe déjà." }
const TITULAIRE_NON_MODIFIABLE: EtatFormulaire = {
  message: "Votre prénom et votre nom se modifient dans « Mon profil ».",
}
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

// US-17 : le titulaire du compte s'inscrit lui-même. Son prénom et son nom
// viennent du compte; aucune date de naissance (Loi 25, minimisation).
// Un seul profil titulaire par compte.
export async function ajouterTitulaire(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const compteId = await exigerCompteId()
  const r = schemaCreationTitulaire.safeParse(Object.fromEntries(formData))
  if (!r.success) return erreursDe(r.error)

  const cree = await prisma.$transaction(async (tx) => {
    // Le verrou sur le compte sérialise deux envois simultanés du formulaire.
    await tx.$queryRaw`SELECT 1 FROM "CompteUtilisateur" WHERE "compteId" = ${compteId} FOR UPDATE`
    const existant = await tx.eleve.findFirst({
      where: { compteId, estTitulaire: true },
      select: { eleveId: true },
    })
    if (existant) return false

    const compte = await tx.compteUtilisateur.findUniqueOrThrow({
      where: { compteId },
      select: { prenom: true, nom: true },
    })
    await tx.eleve.create({
      data: {
        compteId,
        prenom: compte.prenom,
        nom: compte.nom,
        estTitulaire: true,
        consentementLe: new Date(),
      },
    })
    return true
  })
  if (!cree) return DEJA_TITULAIRE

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

  const eleve = await prisma.eleve.findFirst({
    where: { eleveId, compteId },
    select: { estTitulaire: true },
  })
  if (!eleve) return INTROUVABLE

  // Titulaire (US-17) : rien à modifier ici. Son prénom et son nom restent ceux
  // du compte (« Mon profil ») et aucune date de naissance n'est conservée.
  if (eleve.estTitulaire) return TITULAIRE_NON_MODIFIABLE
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
