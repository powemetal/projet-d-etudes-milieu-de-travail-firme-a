"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { exigerAdmin } from "@/lib/acces-admin"
import { prisma } from "@/lib/db"
import { filtreOccupeUnePlace } from "@/lib/inscriptions"
import { schemaCours, verifierCapacite } from "@/lib/validation/cours"
import { erreursDe, type EtatFormulaire } from "@/lib/validation/etat-formulaire"
import { lireIdentifiant, MESSAGE_IDENTIFIANT_INVALIDE } from "@/lib/validation/identifiant"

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
    prisma.professeur.findUnique({
      where: { professeurId: reste.professeurId },
      include: { compte: { select: { roles: { where: { role: { nom: "PROFESSEUR" } } } } } },
    }),
  ])
  if (!salle) return { etat: { erreurs: { salleId: ["Cette salle n'existe pas."] } } }
  if (!professeur) {
    return { etat: { erreurs: { professeurId: ["Ce professeur n'existe pas."] } } }
  }
  // #149 : un professeur retiré (sans le rôle) n'est plus assignable. Un cours
  // existant peut garder son ancien professeur (historique).
  if (professeur.compte.roles.length === 0) {
    const actuel =
      coursId === undefined
        ? null
        : await prisma.cours.findUnique({ where: { coursId }, select: { professeurId: true } })
    if (actuel?.professeurId !== professeur.professeurId) {
      return { etat: { erreurs: { professeurId: ["Ce professeur a été retiré."] } } }
    }
  }

  const actives =
    coursId === undefined
      ? 0
      : await prisma.inscriptionEleve.count({
          where: { coursId, ...filtreOccupeUnePlace(new Date()) },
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
  idRecu: number,
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  await exigerAdmin()
  const coursId = lireIdentifiant(idRecu)
  if (coursId === null) return { message: MESSAGE_IDENTIFIANT_INVALIDE }
  if (!(await prisma.cours.findUnique({ where: { coursId } }))) {
    return { message: "Ce cours n'existe plus." }
  }
  const { etat, donnees } = await valider(formData, coursId)
  if (!donnees) return etat!

  await prisma.cours.update({ where: { coursId }, data: donnees })
  rafraichir()
  redirect("/admin/cours")
}

export async function supprimerCours(idRecu: number): Promise<EtatFormulaire> {
  await exigerAdmin()
  const coursId = lireIdentifiant(idRecu)
  if (coursId === null) return { message: MESSAGE_IDENTIFIANT_INVALIDE }
  const nb = await prisma.inscriptionEleve.count({ where: { coursId } })
  if (nb > 0) {
    return { message: `Suppression refusée : ${nb} inscription(s) liée(s) à ce cours.` }
  }

  await prisma.cours.deleteMany({ where: { coursId } })
  rafraichir()
  return {}
}
