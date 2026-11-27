import FormulaireCours from "../FormulaireCours"
import { creerCours } from "../actions"
import { optionsFormulaireCours } from "../options"

export const dynamic = "force-dynamic"

export default async function Page() {
  const { salles, professeurs } = await optionsFormulaireCours()
  return (
    <div>
      <h1 className="text-2xl font-bold text-marque">Nouveau cours</h1>
      <FormulaireCours
        action={creerCours}
        salles={salles}
        professeurs={professeurs}
        libelleBouton="Créer le cours"
      />
    </div>
  )
}
