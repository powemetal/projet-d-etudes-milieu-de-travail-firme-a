"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { exigerAdmin } from "@/lib/acces-admin"
import { prisma } from "@/lib/db"
import { STATUTS_INSCRIPTION_ACTIVE } from "@/lib/inscriptions"
import { schemaCours, verifierCapacite } from "@/lib/validation/cours"
import { erreursDe, type EtatFormulaire } from "@/lib/validation/etat-formulaire"

function rafraichir() {
  revalidatePath("/admin")
  revalidatePath("/admin/cours")
  revalidatePath("/cours")
}

async function valider(formData: FormData, coursId?: number) {
  const r = schemaCours.safeParse(Object.fromEntries(formData))
  if (!r.success) return { etat: erreursDe(r.error) }
  const { prix, heureDebut, dateDebutSession, ...reste } = r.data

  const [salle, professeur] = await Promise.all([
    prisma.salle.findUnique({ where: { salleId: reste.salleId } }),
    prisma.professeur.findUnique({ where: { professeurId: reste.professeurId } }),
  ])
  if (!salle) return { etat: { erreurs: { salleId: ["Cette salle n'existe pas."] } } }
  if (!professeur) {
    return { etat: { erreurs: { professeurId: ["Ce professeur n'existe pas."] } } }
  }

  const actives =
    coursId === undefined
      ? 0
      : await prisma.inscriptionEleve.count({
          where: { coursId, statut: { in: STATUTS_INSCRIPTION_ACTIVE } },
        })
  const erreurCapacite = verifierCapacite(reste.capacite, salle.capacite, actives)
  if (erreurCapacite) return { etat: { erreurs: { capacite: [erreurCapacite] } } }

  return {
    donnees: {
      ...reste,
      prixSessionCents: prix,
      heureDebut: new Date(`1970-01-01T${heureDebut}:00.000Z`),
      dateDebutSession: new Date(`${dateDebutSession}T00:00:00.000Z`),
    },
  }
}

export async function creerCours(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const { etat, donnees } = await valider(formData)
  if (!donnees) return etat!

  await prisma.cours.create({ data: donnees })
  rafraichir()
  redirect("/admin/cours")
}

export async function modifierCours(
  coursId: number,
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  if (!(await prisma.cours.findUnique({ where: { coursId } }))) {
    return { message: "Ce cours n'existe plus." }
  }
  const { etat, donnees } = await valider(formData, coursId)
  if (!donnees) return etat!

  await prisma.cours.update({ where: { coursId }, data: donnees })
  rafraichir()
  redirect("/admin/cours")
}

export async function supprimerCours(coursId: number): Promise<EtatFormulaire> {
  await exigerAdmin()
  const nb = await prisma.inscriptionEleve.count({ where: { coursId } })
  if (nb > 0) {
    return { message: `Suppression refusée : ${nb} inscription(s) liée(s) à ce cours.` }
  }

  await prisma.cours.deleteMany({ where: { coursId } })
  rafraichir()
  return {}
}
