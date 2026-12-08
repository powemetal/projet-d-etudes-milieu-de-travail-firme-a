"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { exigerAdmin } from "@/lib/acces-admin"
import { prisma } from "@/lib/db"
import { modifierSalleVerifiee } from "@/lib/salle.serveur"
import { schemaSalle } from "@/lib/validation/salle"
import { erreursDe, type EtatFormulaire } from "@/lib/validation/etat-formulaire"
import { lireIdentifiant, MESSAGE_IDENTIFIANT_INVALIDE } from "@/lib/validation/identifiant"

export async function creerSalle(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const r = schemaSalle.safeParse(Object.fromEntries(formData))
  if (!r.success) return erreursDe(r.error)

  await prisma.salle.create({ data: r.data })
  revalidatePath("/admin/salles")
  redirect("/admin/salles")
}

export async function modifierSalle(
  idRecu: number,
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const salleId = lireIdentifiant(idRecu)
  if (salleId === null) return { message: MESSAGE_IDENTIFIANT_INVALIDE }
  const r = schemaSalle.safeParse(Object.fromEntries(formData))
  if (!r.success) return erreursDe(r.error)

  // RM-01 (#140) : refusée si un cours de la salle a plus d'inscriptions actives.
  const refus = await modifierSalleVerifiee(salleId, r.data)
  if (refus) return refus

  revalidatePath("/admin/salles")
  redirect("/admin/salles")
}

export async function supprimerSalle(
  idRecu: number,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const salleId = lireIdentifiant(idRecu)
  if (salleId === null) return { message: MESSAGE_IDENTIFIANT_INVALIDE }
  const nbCours = await prisma.cours.count({ where: { salleId } })
  if (nbCours > 0) {
    return {
      message: `Suppression refusée : ${nbCours} cours sont rattachés à cette salle.`,
    }
  }

  await prisma.salle.deleteMany({ where: { salleId } })
  revalidatePath("/admin/salles")
  return {}
}
