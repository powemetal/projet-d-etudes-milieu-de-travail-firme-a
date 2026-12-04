import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { centsEnDollars } from "@/lib/validation/cours"
import FormulaireCours from "../FormulaireCours"
import { modifierCours } from "../actions"
import { optionsFormulaireCours } from "../options"
import { exigerAdmin } from "@/lib/acces-admin"

export const metadata: Metadata = { title: "Modifier le cours" }
export const dynamic = "force-dynamic"

// Rôle ADMIN vérifié dans la page même : le layout /admin ne suffit pas,
// il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page({ params }: PageProps<"/admin/cours/[id]">) {
  await exigerAdmin()
  const coursId = Number((await params).id)
  if (!Number.isInteger(coursId)) notFound()

  const c = await prisma.cours.findUnique({ where: { coursId } })
  if (!c) notFound()
  const { salles, professeurs } = await optionsFormulaireCours()

  return (
    <FormulaireCours
      action={modifierCours.bind(null, coursId)}
      salles={salles}
      professeurs={professeurs}
      titre="Modifier le cours"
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
  )
}
