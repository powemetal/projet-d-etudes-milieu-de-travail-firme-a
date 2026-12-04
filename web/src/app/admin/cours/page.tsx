import type { Metadata } from "next"
import ListeCoursGestion from "@/components/gestion-cours/ListeCoursGestion"
import { listerCoursGestion } from "@/lib/gestion-cours.serveur"
import { exigerAdmin } from "@/lib/acces-admin"

export const metadata: Metadata = { title: "Gestion des cours" }
export const dynamic = "force-dynamic"

// Rôle ADMIN vérifié dans la page même : le layout /admin ne suffit pas,
// il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page() {
  await exigerAdmin()
  const cours = await listerCoursGestion()

  return (
    <>
      <h1 className="sr-only">Gestion des cours</h1>
      <ListeCoursGestion cours={cours} gestion messageAucunCours="Aucun cours pour le moment." />
    </>
  )
}
