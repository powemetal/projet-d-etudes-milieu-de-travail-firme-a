import { prisma } from "@/lib/db"
import { STATUTS_INSCRIPTION_ACTIVE } from "@/lib/inscriptions"
import { placesRestantesPourCours } from "@/lib/places.serveur"

export const dynamic = "force-dynamic"

export default async function TableauDeBord() {
  const cours = await prisma.cours.findMany({
    orderBy: [{ annee: "desc" }, { nom: "asc" }],
    select: {
      coursId: true,
      nom: true,
      capacite: true,
      _count: {
        select: {
          inscriptions: { where: { statut: { in: STATUTS_INSCRIPTION_ACTIVE } } },
        },
      },
    },
  })

  const places = await placesRestantesPourCours(cours.map((c) => c.coursId))

  return (
    <div>
      <h1 className="text-2xl font-bold text-marque">Tableau de bord</h1>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Places restantes par cours</h2>
        {cours.length === 0 ? (
          <p className="mt-2">Aucun cours pour le moment.</p>
        ) : (
          <table className="mt-3 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-accent">
                <th className="py-2">Cours</th>
                <th className="py-2">Inscrits</th>
                <th className="py-2">Capacité</th>
                <th className="py-2">Places restantes</th>
              </tr>
            </thead>
            <tbody>
              {cours.map((c) => (
                <tr key={c.coursId} className="border-b border-accent/60">
                  <td className="py-2">{c.nom}</td>
                  <td className="py-2">{c._count.inscriptions}</td>
                  <td className="py-2">{c.capacite}</td>
                  <td className="py-2 font-medium">
                    {places.get(c.coursId) ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Commandes en retard</h2>
        <p className="mt-2">Cette section sera bientôt disponible.</p>
      </section>
    </div>
  )
}
