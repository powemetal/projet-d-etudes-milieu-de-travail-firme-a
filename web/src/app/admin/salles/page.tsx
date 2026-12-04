import Link from "next/link"
import BoutonSupprimer from "@/components/BoutonSupprimer"
import { prisma } from "@/lib/db"
import { supprimerSalle } from "./actions"
import { exigerAdmin } from "@/lib/acces-admin"

export const dynamic = "force-dynamic"

// Rôle ADMIN vérifié dans la page même : le layout /admin ne suffit pas,
// il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page() {
  await exigerAdmin()
  const salles = await prisma.salle.findMany({
    orderBy: { nom: "asc" },
    include: { _count: { select: { cours: true } } },
  })

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-marque">Salles</h1>
        <Link
          href="/admin/salles/nouvelle"
          className="rounded bg-marque px-4 py-2 text-lg font-medium text-white hover:bg-marque-fonce"
        >
          Nouvelle salle
        </Link>
      </div>

      {salles.length === 0 ? (
        <p className="mt-4">Aucune salle pour le moment.</p>
      ) : (
        <table className="mt-4 w-full text-left text-lg">
          <thead>
            <tr className="border-b border-accent">
              <th className="py-2">Nom</th>
              <th className="py-2">Capacité</th>
              <th className="py-2">Cours</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {salles.map((s) => (
              <tr key={s.salleId} className="border-b border-accent/60 align-top">
                <td className="py-2">{s.nom}</td>
                <td className="py-2">{s.capacite}</td>
                <td className="py-2">{s._count.cours}</td>
                <td className="flex gap-4 py-2">
                  <Link
                    href={`/admin/salles/${s.salleId}`}
                    className="text-marque hover:underline"
                  >
                    Modifier
                  </Link>
                  <BoutonSupprimer
                    action={supprimerSalle.bind(null, s.salleId)}
                    confirmation={`Supprimer la salle « ${s.nom} » ?`}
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
