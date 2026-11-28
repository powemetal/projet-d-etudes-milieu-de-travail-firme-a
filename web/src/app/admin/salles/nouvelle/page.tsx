import FormulaireSalle from "../FormulaireSalle"
import { creerSalle } from "../actions"

export default function Page() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-marque">Nouvelle salle</h1>
      <FormulaireSalle action={creerSalle} libelleBouton="Créer la salle" />
    </div>
  )
}
