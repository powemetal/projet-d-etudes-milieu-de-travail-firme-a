import BoutonSupprimer from "@/components/BoutonSupprimer"
import { prisma } from "@/lib/db"
import { FILTRE_PROFESSEUR_ACTIF } from "@/lib/professeur-actif"
import { retirerProfesseur } from "./actions"
import FormulaireNommer from "./FormulaireNommer"
import { exigerAdmin } from "@/lib/acces-admin"

export const dynamic = "force-dynamic"

// Rôle ADMIN vérifié dans la page même : le layout /admin ne suffit pas,
// il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page() {
  await exigerAdmin()
  const professeurs = await prisma.professeur.findMany({
    where: FILTRE_PROFESSEUR_ACTIF,
    orderBy: { compte: { nom: "asc" } },
    include: { compte: true, _count: { select: { cours: true } } },
  })

  return (
    <div>
      <h1 className="texte-titre-1 text-SP1">Professeurs</h1>
      <FormulaireNommer />

      {professeurs.length === 0 ? (
        <p className="mt-8 texte-corps-italique text-SP1">Aucun professeur pour le moment.</p>
      ) : (
        <table className="mt-8 w-full text-left text-lg text-SP1">
          <thead>
            <tr className="border-b-2 border-SP2">
              <th className="py-2">Nom</th>
              <th className="py-2">Courriel</th>
              <th className="py-2">Cours</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {professeurs.map((p) => (
              <tr key={p.professeurId} className="border-b border-SP4 align-top">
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
