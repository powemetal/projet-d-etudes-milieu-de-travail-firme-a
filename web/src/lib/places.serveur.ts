import { prisma } from "@/lib/db"
import type { Prisma } from "@/generated/prisma/client"
import type { StatutInscription } from "@/generated/prisma/enums"
import { calculerPlacesRestantes } from "@/lib/places"

const selectionPlaces = {
  coursId: true,
  capacite: true,
  salle: { select: { capacite: true } },
  inscriptions: {
    where: {
      statut: { in: ["CONFIRMEE", "EN_ATTENTE_PAIEMENT"] as StatutInscription[] },
    },
    select: { statut: true, commande: { select: { expireLe: true } } },
  },
} satisfies Prisma.CoursSelect

// Places restantes pour plusieurs cours (une seule requête). Les cours
// inexistants sont absents du résultat.
export async function placesRestantesPourCours(
  coursIds: number[],
): Promise<Map<number, number>> {
  const maintenant = new Date()
  const cours = await prisma.cours.findMany({
    where: { coursId: { in: coursIds } },
    select: selectionPlaces,
  })
  return new Map(
    cours.map((c) => [
      c.coursId,
      calculerPlacesRestantes(
        {
          capaciteCours: c.capacite,
          capaciteSalle: c.salle.capacite,
          inscriptions: c.inscriptions.map((i) => ({
            statut: i.statut,
            commandeExpireLe: i.commande.expireLe,
          })),
        },
        maintenant,
      ),
    ]),
  )
}

// Places restantes d'un cours, ou null s'il n'existe pas.
export async function placesRestantes(coursId: number): Promise<number | null> {
  const resultat = await placesRestantesPourCours([coursId])
  return resultat.get(coursId) ?? null
}
