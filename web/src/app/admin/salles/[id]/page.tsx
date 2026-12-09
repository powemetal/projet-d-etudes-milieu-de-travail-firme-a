import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import FormulaireSalle from "../FormulaireSalle"
import { modifierSalle } from "../actions"
import { exigerAdmin } from "@/lib/acces-admin"

export const dynamic = "force-dynamic"

// Rôle ADMIN vérifié dans la page même : le layout /admin ne suffit pas,
// il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page({ params }: PageProps<"/admin/salles/[id]">) {
  await exigerAdmin()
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
        aideCapacite="Elle ne peut pas descendre sous les inscriptions actives d'un cours en cours ou à venir. Les cours en cours ou à venir dont la capacité dépasse la nouvelle valeur sont abaissés à celle-ci; les cours des sessions terminées ne sont pas modifiés."
      />
    </div>
  )
}
