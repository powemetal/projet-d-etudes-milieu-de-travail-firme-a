import Link from "next/link"
import BoutonSupprimer from "@/components/BoutonSupprimer"
import { prisma } from "@/lib/db"
import { centsEnDollars } from "@/lib/validation/cours"
import { supprimerCours } from "./actions"

export const dynamic = "force-dynamic"

export default async function Page() {
  const cours = await prisma.cours.findMany({
    orderBy: [{ annee: "desc" }, { nom: "asc" }],
    include: {
      salle: true,
      professeur: { include: { compte: true } },
      _count: { select: { inscriptions: true } },
    },
  })

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-marque">Cours</h1>
        <Link
          href="/admin/cours/nouveau"
          className="rounded bg-marque px-4 py-2 text-sm font-medium text-white hover:bg-marque-fonce"
        >
          Nouveau cours
        </Link>
      </div>

      {cours.length === 0 ? (
        <p className="mt-4">Aucun cours pour le moment.</p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-accent">
              <th className="py-2">Nom</th>
              <th className="py-2">Session</th>
              <th className="py-2">Salle</th>
              <th className="py-2">Professeur</th>
              <th className="py-2">Capacité</th>
              <th className="py-2">Prix</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {cours.map((c) => (
              <tr key={c.coursId} className="border-b border-accent/60 align-top">
                <td className="py-2">{c.nom}</td>
                <td className="py-2">
                  {c.session.charAt(0) + c.session.slice(1).toLowerCase()} {c.annee}
                </td>
                <td className="py-2">{c.salle.nom}</td>
                <td className="py-2">
                  {c.professeur.compte.prenom} {c.professeur.compte.nom}
                </td>
                <td className="py-2">{c.capacite}</td>
                <td className="py-2">{centsEnDollars(c.prixSessionCents)} $</td>
                <td className="flex gap-4 py-2">
                  <Link
                    href={`/admin/cours/${c.coursId}`}
                    className="text-marque hover:underline"
                  >
                    Modifier
                  </Link>
                  <BoutonSupprimer
                    action={supprimerCours.bind(null, c.coursId)}
                    confirmation={`Supprimer le cours « ${c.nom} » ?`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
