import { prisma } from "@/lib/db"
import type { Prisma } from "@/generated/prisma/client"
import { DUREE_SESSION_JOURS } from "@/lib/anonymisation"
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue"
import type { CoursLePlusRempli, DonneesSalle } from "@/lib/validation/salle"
import { verifierCapaciteSalle } from "@/lib/validation/salle"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"

export const MESSAGE_SALLE_INTROUVABLE = "Cette salle n'existe plus."

export type ResultatModificationSalle =
  | { ok: false; etat: EtatFormulaire }
  // coursAjustes : nombre de cours non terminés dont la capacité a été abaissée
  // à celle de la salle.
  | { ok: true; coursAjustes: number }

const MS_PAR_JOUR = 24 * 60 * 60 * 1000

// Cours dont la session n'est pas terminée (en cours ou à venir). Le schéma n'a
// pas de date de fin : une session dure DUREE_SESSION_JOURS après son début,
// comme pour l'anonymisation (lib/anonymisation.ts). Les cours des sessions
// terminées gardent leurs inscriptions CONFIRMEE pour toujours : ils ne doivent
// ni bloquer ni modifier une salle (revue de la PR #48).
export function filtreCoursNonTermine(maintenant: Date): Prisma.CoursWhereInput {
  return {
    dateDebutSession: { gt: new Date(maintenant.getTime() - DUREE_SESSION_JOURS * MS_PAR_JOUR) },
  }
}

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
// ses cours non terminés (RM-01, #140). Tout se passe dans une transaction :
// 1. verrou sur la salle (deux administrateurs qui la modifient passent l'un après l'autre);
// 2. verrou sur ses cours, en ordre croissant comme le panier et le webhook
//    (pas d'interblocage) : une réservation en cours sur un de ces cours se
//    termine avant le comptage, et la suivante lira la nouvelle capacité;
// 3. comptage sur les cours non terminés seulement, vérification;
// 4. mise à jour de la salle, puis capacité des cours non terminés abaissée à
//    celle de la salle si elle la dépasse (revue de la PR #48). Sans cela, la
//    modification d'un de ces cours (même son prix) serait refusée ensuite par
//    verifierCapacite (« dépasse celle de la salle »). La vérification de
//    l'étape 3 garantit que la nouvelle capacité reste au moins égale à leurs
//    inscriptions actives. Les cours terminés ne sont pas touchés (historique).
// L'appelant doit avoir vérifié le rôle ADMIN.
export async function modifierSalleVerifiee(
  salleId: number,
  donnees: DonneesSalle,
  maintenant: Date = new Date(),
): Promise<ResultatModificationSalle> {
  return prisma.$transaction(async (tx) => {
    const salle = await tx.$queryRaw<{ salleId: number }[]>`SELECT "salleId" FROM "Salle" WHERE "salleId" = ${salleId} FOR UPDATE`
    if (salle.length === 0) return { ok: false, etat: { message: MESSAGE_SALLE_INTROUVABLE } }

    await tx.$queryRaw`SELECT 1 FROM "Cours" WHERE "salleId" = ${salleId} ORDER BY "coursId" FOR UPDATE`

    const coursNonTermines = { salleId, ...filtreCoursNonTermine(maintenant) }
    const parStatut = await tx.inscriptionEleve.groupBy({
      by: ["coursId", "statut"],
      where: { cours: coursNonTermines, ...filtreOccupeUnePlace(maintenant) },
      _count: { _all: true },
    })
    const erreur = verifierCapaciteSalle(
      donnees.capacite,
      await coursLePlusRempli(tx, parStatut),
    )
    if (erreur) return { ok: false, etat: { erreurs: { capacite: [erreur] } } }

    await tx.salle.update({ where: { salleId }, data: donnees })
    const { count } = await tx.cours.updateMany({
      where: { ...coursNonTermines, capacite: { gt: donnees.capacite } },
      data: { capacite: donnees.capacite },
    })
    return { ok: true, coursAjustes: count }
  })
}
