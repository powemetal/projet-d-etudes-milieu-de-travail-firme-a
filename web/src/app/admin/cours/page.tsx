import type { Metadata } from "next"
import ListeCoursGestion from "@/components/gestion-cours/ListeCoursGestion"
import { listerCoursGestion } from "@/lib/gestion-cours.serveur"

export const metadata: Metadata = { title: "Gestion des cours" }
export const dynamic = "force-dynamic"

// Accès ADMIN vérifié par le layout /admin (exigerAdmin).
export default async function Page() {
  const cours = await listerCoursGestion()

  return (
    <>
      <h1 className="sr-only">Gestion des cours</h1>
      <ListeCoursGestion cours={cours} gestion messageAucunCours="Aucun cours pour le moment." />
    </>
  )
}
