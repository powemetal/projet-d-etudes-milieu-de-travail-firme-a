import { prisma } from "@/lib/db"
import type { Prisma } from "@/generated/prisma/client"
import type { DonneesSalle } from "@/lib/validation/salle"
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

    const parCours = await tx.inscriptionEleve.groupBy({
      by: ["coursId"],
      where: { cours: { salleId }, ...filtreOccupeUnePlace(maintenant) },
      _count: { _all: true },
    })
    const inscriptionsMax = Math.max(0, ...parCours.map((c) => c._count._all))

    const erreur = verifierCapaciteSalle(donnees.capacite, inscriptionsMax)
    if (erreur) return { erreurs: { capacite: [erreur] } }

    await tx.salle.update({ where: { salleId }, data: donnees })
    return null
  })
}
