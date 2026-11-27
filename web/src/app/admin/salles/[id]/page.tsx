import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import FormulaireSalle from "../FormulaireSalle"
import { modifierSalle } from "../actions"

export const dynamic = "force-dynamic"

export default async function Page({ params }: PageProps<"/admin/salles/[id]">) {
  const salleId = Number((await params).id)
  if (!Number.isInteger(salleId)) notFound()

  const salle = await prisma.salle.findUnique({ where: { salleId } })
  if (!salle) notFound()

  return (
    <div>
      <h1 className="text-2xl font-bold text-marque">Modifier la salle</h1>
      <FormulaireSalle
        action={modifierSalle.bind(null, salleId)}
        valeurs={{ nom: salle.nom, capacite: salle.capacite }}
        libelleBouton="Enregistrer"
      />
    </div>
  )
}
