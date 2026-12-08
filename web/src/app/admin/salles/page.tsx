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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="texte-titre-1 text-SP1">Salles</h1>
        <Link
          href="/admin/salles/nouvelle"
          className="rounded-[var(--rayon-bouton)] bg-SP3 px-5 py-3 texte-corps-taille font-extrabold italic text-SP1 transition-colors hover:text-SP2"
        >
          Nouvelle salle
        </Link>
      </div>

      {salles.length === 0 ? (
        <p className="mt-6 texte-corps-italique text-SP1">Aucune salle pour le moment.</p>
      ) : (
        <table className="mt-6 w-full text-left text-lg text-SP1">
          <thead>
            <tr className="border-b-2 border-SP2">
              <th className="py-2">Nom</th>
              <th className="py-2">Capacité</th>
              <th className="py-2">Cours</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {salles.map((s) => (
              <tr key={s.salleId} className="border-b border-SP4 align-top">
                <td className="py-2">{s.nom}</td>
                <td className="py-2">{s.capacite}</td>
                <td className="py-2">{s._count.cours}</td>
                <td className="flex gap-4 py-2">
                  <Link
                    href={`/admin/salles/${s.salleId}`}
                    className="font-bold text-SP2 hover:underline"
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
