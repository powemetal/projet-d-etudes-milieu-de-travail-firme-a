"use server"

import { revalidatePath } from "next/cache"
import { exigerAdmin } from "@/lib/acces-admin"
import { prisma } from "@/lib/db"
import { schemaCourrielProfesseur } from "@/lib/validation/professeur"
import { MESSAGE_COMPTE_INTROUVABLE } from "./messages"
import { erreursDe, type EtatFormulaire } from "@/lib/validation/etat-formulaire"
import { lireIdentifiant, MESSAGE_IDENTIFIANT_INVALIDE } from "@/lib/validation/identifiant"

// #144 (revue de la PR #50) : succes distingue la confirmation d'un refus, pour
// que le formulaire n'affiche pas un refus avec le style d'une réussite.
export type EtatNommer = EtatFormulaire & { succes?: true }

export async function nommerProfesseur(
  _etat: EtatNommer,
  formData: FormData,
): Promise<EtatNommer> {
  await exigerAdmin()
  const r = schemaCourrielProfesseur.safeParse(Object.fromEntries(formData))
  if (!r.success) return erreursDe(r.error)

  const compte = await prisma.compteUtilisateur.findFirst({
    where: { email: { equals: r.data.courriel, mode: "insensitive" } },
    include: { professeur: true },
  })
  if (!compte) return { message: MESSAGE_COMPTE_INTROUVABLE }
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
  return { succes: true, message: `${compte.prenom} ${compte.nom} est maintenant professeur.` }
}

export async function retirerProfesseur(
  idRecu: number,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const professeurId = lireIdentifiant(idRecu)
  if (professeurId === null) return { message: MESSAGE_IDENTIFIANT_INVALIDE }

  // #141 : vérification et suppression dans la même transaction. Le verrou
  // FOR UPDATE sur le professeur bloque l'assignation d'un cours pendant ce
  // temps (la clé étrangère de Cours doit lire cette ligne) : un cours assigné
  // juste avant est compté, et aucun ne peut l'être entre le comptage et la
  // suppression (avant : erreur de clé étrangère, page 500).
  const refus = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "Professeur" WHERE "professeurId" = ${professeurId} FOR UPDATE`
    const prof = await tx.professeur.findUnique({
      where: { professeurId },
      include: { _count: { select: { cours: true } } },
    })
    if (!prof) return { message: "Ce professeur n'existe plus." }
    if (prof._count.cours > 0) {
      return {
        message: `Retrait refusé : ${prof._count.cours} cours sont assignés à ce professeur.`,
      }
    }

    await tx.professeur.delete({ where: { professeurId } })
    await tx.compteUtilisateurRole.deleteMany({
      where: { compteId: prof.compteId, role: { nom: "PROFESSEUR" } },
    })
    return null
  })
  if (refus) return refus

  revalidatePath("/admin/professeurs")
  return {}
}
