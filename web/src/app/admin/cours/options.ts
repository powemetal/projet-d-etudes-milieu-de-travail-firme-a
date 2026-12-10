import { prisma } from "@/lib/db"
import { FILTRE_PROFESSEUR_ACTIF } from "@/lib/professeur-actif"

export async function optionsFormulaireCours() {
  const [salles, profs] = await Promise.all([
    prisma.salle.findMany({ orderBy: { nom: "asc" } }),
    prisma.professeur.findMany({
      where: FILTRE_PROFESSEUR_ACTIF,
      orderBy: { compte: { nom: "asc" } },
      include: { compte: true },
    }),
  ])
  return {
    salles,
    professeurs: profs.map((p) => ({
      professeurId: p.professeurId,
      libelle: `${p.compte.prenom} ${p.compte.nom}`,
    })),
  }
}
