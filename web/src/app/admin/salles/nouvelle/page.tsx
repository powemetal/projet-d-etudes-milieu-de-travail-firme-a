import FormulaireSalle from "../FormulaireSalle"
import { creerSalle } from "../actions"

export default function Page() {
  return (
    <FormulaireSalle action={creerSalle} titre="Nouvelle salle" libelleBouton="Créer la salle" />
  )
}
