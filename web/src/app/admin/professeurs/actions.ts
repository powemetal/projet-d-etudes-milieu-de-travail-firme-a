"use server"

import { revalidatePath } from "next/cache"
import { exigerAdmin } from "@/lib/acces-admin"
import { prisma } from "@/lib/db"
import { schemaCourrielProfesseur } from "@/lib/validation/professeur"
import { erreursDe, type EtatFormulaire } from "@/lib/validation/etat-formulaire"

export async function nommerProfesseur(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const r = schemaCourrielProfesseur.safeParse(Object.fromEntries(formData))
  if (!r.success) return erreursDe(r.error)

  const compte = await prisma.compteUtilisateur.findFirst({
    where: { email: { equals: r.data.courriel, mode: "insensitive" } },
    include: { professeur: true },
  })
  if (!compte) return { message: "Aucun compte ne correspond à ce courriel." }
  if (compte.professeur) return { message: "Ce compte est déjà professeur." }

  await prisma.$transaction(async (tx) => {
    const role = await tx.role.upsert({
      where: { nom: "PROFESSEUR" },
      update: {},
      create: { nom: "PROFESSEUR" },
    })
    await tx.compteUtilisateurRole.upsert({
      where: { compteId_roleId: { compteId: compte.compteId, roleId: role.roleId } },
      update: {},
      create: { compteId: compte.compteId, roleId: role.roleId },
    })
    await tx.professeur.create({ data: { compteId: compte.compteId } })
  })

  revalidatePath("/admin/professeurs")
  return { message: `${compte.prenom} ${compte.nom} est maintenant professeur.` }
}

export async function retirerProfesseur(
  professeurId: number,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const prof = await prisma.professeur.findUnique({
    where: { professeurId },
    include: { _count: { select: { cours: true } } },
  })
  if (!prof) return { message: "Ce professeur n'existe plus." }
  if (prof._count.cours > 0) {
    return {
      message: `Retrait refusé : ${prof._count.cours} cours sont assignés à ce professeur.`,
    }
  }

  await prisma.$transaction([
    prisma.professeur.delete({ where: { professeurId } }),
    prisma.compteUtilisateurRole.deleteMany({
      where: { compteId: prof.compteId, role: { nom: "PROFESSEUR" } },
    }),
  ])

  revalidatePath("/admin/professeurs")
  return {}
}
