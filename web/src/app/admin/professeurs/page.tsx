import BoutonSupprimer from "@/components/BoutonSupprimer"
import { prisma } from "@/lib/db"
import { retirerProfesseur } from "./actions"
import FormulaireNommer from "./FormulaireNommer"
import { exigerAdmin } from "@/lib/acces-admin"

export const dynamic = "force-dynamic"

// Rôle ADMIN vérifié dans la page même : le layout /admin ne suffit pas,
// il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page() {
  await exigerAdmin()
  const professeurs = await prisma.professeur.findMany({
    orderBy: { compte: { nom: "asc" } },
    include: { compte: true, _count: { select: { cours: true } } },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-marque">Professeurs</h1>
      <FormulaireNommer />

      {professeurs.length === 0 ? (
        <p className="mt-6">Aucun professeur pour le moment.</p>
      ) : (
        <table className="mt-6 w-full text-left text-lg">
          <thead>
            <tr className="border-b border-accent">
              <th className="py-2">Nom</th>
              <th className="py-2">Courriel</th>
              <th className="py-2">Cours</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {professeurs.map((p) => (
              <tr key={p.professeurId} className="border-b border-accent/60 align-top">
                <td className="py-2">
                  {p.compte.prenom} {p.compte.nom}
                </td>
                <td className="py-2">{p.compte.email}</td>
                <td className="py-2">{p._count.cours}</td>
                <td className="py-2">
                  <BoutonSupprimer
                    libelle="Retirer"
                    action={retirerProfesseur.bind(null, p.professeurId)}
                    confirmation={`Retirer le rôle professeur à ${p.compte.prenom} ${p.compte.nom} ?`}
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
