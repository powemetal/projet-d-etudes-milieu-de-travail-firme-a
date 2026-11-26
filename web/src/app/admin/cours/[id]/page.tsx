import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { centsEnDollars } from "@/lib/validation/cours"
import FormulaireCours from "../FormulaireCours"
import { modifierCours } from "../actions"
import { optionsFormulaireCours } from "../options"

export const dynamic = "force-dynamic"

export default async function Page({ params }: PageProps<"/admin/cours/[id]">) {
  const coursId = Number((await params).id)
  if (!Number.isInteger(coursId)) notFound()

  const c = await prisma.cours.findUnique({ where: { coursId } })
  if (!c) notFound()
  const { salles, professeurs } = await optionsFormulaireCours()

  return (
    <div>
      <h1 className="text-2xl font-bold text-marque">Modifier le cours</h1>
      <FormulaireCours
        action={modifierCours.bind(null, coursId)}
        salles={salles}
        professeurs={professeurs}
        libelleBouton="Enregistrer"
        valeurs={{
          nom: c.nom,
          discipline: c.discipline,
          description: c.description,
          image: c.image,
          jourSemaine: c.jourSemaine,
          heureDebut: c.heureDebut.toISOString().slice(11, 16),
          dureeMinutes: c.dureeMinutes,
          nombreCours: c.nombreCours,
          capacite: c.capacite,
          prix: centsEnDollars(c.prixSessionCents),
          session: c.session,
          annee: c.annee,
          dateDebutSession: c.dateDebutSession.toISOString().slice(0, 10),
          salleId: c.salleId,
          professeurId: c.professeurId,
        }}
      />
    </div>
  )
}
