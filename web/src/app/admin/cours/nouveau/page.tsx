import type { Metadata } from "next"
import FormulaireCours from "../FormulaireCours"
import { creerCours } from "../actions"
import { optionsFormulaireCours } from "../options"
import { exigerAdmin } from "@/lib/acces-admin"

export const metadata: Metadata = { title: "Créer un cours" }
export const dynamic = "force-dynamic"

// Rôle ADMIN vérifié dans la page même : le layout /admin ne suffit pas,
// il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page() {
  await exigerAdmin()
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
