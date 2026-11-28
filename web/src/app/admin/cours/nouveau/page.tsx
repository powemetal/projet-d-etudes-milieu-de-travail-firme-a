import type { Metadata } from "next"
import FormulaireCours from "../FormulaireCours"
import { creerCours } from "../actions"
import { optionsFormulaireCours } from "../options"

export const metadata: Metadata = { title: "Créer un cours" }
export const dynamic = "force-dynamic"

export default async function Page() {
  const { salles, professeurs } = await optionsFormulaireCours()
  return (
    <FormulaireCours
      action={creerCours}
      salles={salles}
      professeurs={professeurs}
      titre="Créer un nouveau cours"
      libelleBouton="Créer ce cours"
    />
  )
}
