import { prisma } from "@/lib/db"

export async function optionsFormulaireCours() {
  const [salles, profs] = await Promise.all([
    prisma.salle.findMany({ orderBy: { nom: "asc" } }),
    prisma.professeur.findMany({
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
