import type { Metadata } from "next"
import ListeCoursGestion from "@/components/gestion-cours/ListeCoursGestion"
import { prisma } from "@/lib/db"
import { listerCoursGestion } from "@/lib/gestion-cours.serveur"
import { exigerRole } from "@/lib/roles.serveur"

export const metadata: Metadata = { title: "Mes cours" }

// Le professeur ne voit que SES cours, en lecture seule (maquette GestionCoursProf.png).
export default async function Page() {
  const compte = await exigerRole("PROFESSEUR")
  const professeur = await prisma.professeur.findUnique({
    where: { compteId: compte.compteId },
    select: { professeurId: true },
  })
  const cours = professeur ? await listerCoursGestion(professeur.professeurId) : []

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="sr-only">Mes cours</h1>
      <ListeCoursGestion
        cours={cours}
        gestion={false}
        messageAucunCours="Aucun cours ne vous est assigné pour le moment."
      />
    </div>
  )
}
