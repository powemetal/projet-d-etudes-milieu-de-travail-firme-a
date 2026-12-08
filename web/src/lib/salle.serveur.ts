import { prisma } from "@/lib/db"
import type { Prisma } from "@/generated/prisma/client"
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue"
import type { CoursLePlusRempli, DonneesSalle } from "@/lib/validation/salle"
import { verifierCapaciteSalle } from "@/lib/validation/salle"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"

export const MESSAGE_SALLE_INTROUVABLE = "Cette salle n'existe plus."

// Une inscription occupe une place si elle est confirmée, ou en attente de
// paiement dans une commande passée à la caisse et pas encore expirée (RM-02),
// comme `occupeUnePlace` (lib/places.ts). Un article encore dans le panier ne
// compte pas.
function filtreOccupeUnePlace(maintenant: Date): Prisma.InscriptionEleveWhereInput {
  return {
    OR: [
      { statut: "CONFIRMEE" },
      {
        statut: "EN_ATTENTE_PAIEMENT",
        commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: { gt: maintenant } },
      },
    ],
  }
}

type ComptesParStatut = { coursId: number; statut: string; _count: { _all: number } }[]

// Le cours qui a le plus d'inscriptions actives (le plus petit coursId en cas
// d'égalité, pour un message stable), avec son libellé. null si aucun.
async function coursLePlusRempli(
  tx: Prisma.TransactionClient,
  parStatut: ComptesParStatut,
): Promise<CoursLePlusRempli | null> {
  const parCours = new Map<number, { confirmees: number; enAttente: number }>()
  for (const ligne of parStatut) {
    const c = parCours.get(ligne.coursId) ?? { confirmees: 0, enAttente: 0 }
    if (ligne.statut === "CONFIRMEE") c.confirmees += ligne._count._all
    else c.enAttente += ligne._count._all
    parCours.set(ligne.coursId, c)
  }
  const [coursId, comptes] =
    [...parCours.entries()].sort(
      ([idA, a], [idB, b]) => b.confirmees + b.enAttente - (a.confirmees + a.enAttente) || idA - idB,
    )[0] ?? []
  if (coursId === undefined || !comptes) return null

  const cours = await tx.cours.findUnique({
    where: { coursId },
    select: { nom: true, jourSemaine: true, heureDebut: true },
  })
  const libelle = cours
    ? `${cours.nom} • ${formaterJour(cours.jourSemaine)} ${formaterHeureCourte(cours.heureDebut)}`
    : `n° ${coursId}`
  return { libelle, ...comptes }
}

// Modifie une salle sans jamais descendre sous les inscriptions actives d'un de
// ses cours (RM-01, #140). Tout se passe dans une transaction :
// 1. verrou sur la salle (deux administrateurs qui la modifient passent l'un après l'autre);
// 2. verrou sur ses cours, en ordre croissant comme le panier et le webhook
//    (pas d'interblocage) : une réservation en cours sur un de ces cours se
//    termine avant le comptage, et la suivante lira la nouvelle capacité;
// 3. comptage, vérification, mise à jour.
// L'appelant doit avoir vérifié le rôle ADMIN.
export async function modifierSalleVerifiee(
  salleId: number,
  donnees: DonneesSalle,
  maintenant: Date = new Date(),
): Promise<EtatFormulaire | null> {
  return prisma.$transaction(async (tx) => {
    const salle = await tx.$queryRaw<{ salleId: number }[]>`SELECT "salleId" FROM "Salle" WHERE "salleId" = ${salleId} FOR UPDATE`
    if (salle.length === 0) return { message: MESSAGE_SALLE_INTROUVABLE }

    await tx.$queryRaw`SELECT 1 FROM "Cours" WHERE "salleId" = ${salleId} ORDER BY "coursId" FOR UPDATE`

    const parStatut = await tx.inscriptionEleve.groupBy({
      by: ["coursId", "statut"],
      where: { cours: { salleId }, ...filtreOccupeUnePlace(maintenant) },
      _count: { _all: true },
    })
    const erreur = verifierCapaciteSalle(
      donnees.capacite,
      await coursLePlusRempli(tx, parStatut),
    )
    if (erreur) return { erreurs: { capacite: [erreur] } }

    await tx.salle.update({ where: { salleId }, data: donnees })
    return null
  })
}
