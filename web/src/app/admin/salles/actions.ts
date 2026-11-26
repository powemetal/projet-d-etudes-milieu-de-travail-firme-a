"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { exigerAdmin } from "@/lib/acces-admin"
import { prisma } from "@/lib/db"
import { schemaSalle } from "@/lib/validation/salle"
import { erreursDe, type EtatFormulaire } from "@/lib/validation/etat-formulaire"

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
  salleId: number,
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const r = schemaSalle.safeParse(Object.fromEntries(formData))
  if (!r.success) return erreursDe(r.error)

  const existe = await prisma.salle.findUnique({ where: { salleId } })
  if (!existe) return { message: "Cette salle n'existe plus." }

  await prisma.salle.update({ where: { salleId }, data: r.data })
  revalidatePath("/admin/salles")
  redirect("/admin/salles")
}

export async function supprimerSalle(
  salleId: number,
): Promise<EtatFormulaire> {
  await exigerAdmin()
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
