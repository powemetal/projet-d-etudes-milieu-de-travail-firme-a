import { prisma } from "@/lib/db"
import { filtreOccupeUnePlace } from "@/lib/inscriptions"
import { formaterMontant } from "@/lib/catalogue"
import { placesRestantesPourCours } from "@/lib/places.serveur"
import { DELAI_GRACE_JOURS } from "@/lib/retards"
import { listerCommandesEnRetard, type CommandeEnRetard } from "@/lib/retards.serveur"
import { exigerAdmin } from "@/lib/acces-admin"

export const dynamic = "force-dynamic"

// Rôle ADMIN vérifié dans la page même : le layout /admin ne suffit pas,
// il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function TableauDeBord() {
  await exigerAdmin()
  // #147 : « Inscrits » compte comme « Places restantes » (RM-01) : les paniers
  // et les réservations expirées ne comptent pas.
  const cours = await prisma.cours.findMany({
    orderBy: [{ annee: "desc" }, { nom: "asc" }],
    select: {
      coursId: true,
      nom: true,
      capacite: true,
      _count: {
        select: {
          inscriptions: { where: filtreOccupeUnePlace(new Date()) },
        },
      },
    },
  })

  const places = await placesRestantesPourCours(cours.map((c) => c.coursId))
  // #71, RM-05 : retards de paiement des versements mensuels.
  const retards = await listerCommandesEnRetard()
  const horsGrace = retards.filter((r) => r.delaiDeGraceDepasse)
  const enGrace = retards.filter((r) => !r.delaiDeGraceDepasse)

  return (
    <div className="text-SP1">
      <h1 className="texte-titre-1 text-SP1">Tableau de bord</h1>

      <section className="mt-6">
        <h2 className="texte-titre-2 text-SP1">Places restantes par cours</h2>
        {cours.length === 0 ? (
          <p className="mt-2">Aucun cours pour le moment.</p>
        ) : (
          <table className="mt-4 w-full text-left text-lg text-SP1">
            <thead>
              <tr className="border-b-2 border-SP2">
                <th className="py-2">Cours</th>
                <th className="py-2">Inscrits</th>
                <th className="py-2">Capacité</th>
                <th className="py-2">Places restantes</th>
              </tr>
            </thead>
            <tbody>
              {cours.map((c) => (
                <tr key={c.coursId} className="border-b border-SP4">
                  <td className="py-2">{c.nom}</td>
                  <td className="py-2">{c._count.inscriptions}</td>
                  <td className="py-2">{c.capacite}</td>
                  <td className="py-2 font-medium">
                    {places.get(c.coursId) ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section id="retards" className="mt-8">
        <h2 className="texte-titre-2 text-SP1">
          Commandes en retard depuis plus de {DELAI_GRACE_JOURS} jours
        </h2>
        <p className="mt-1">
          Période de grâce terminée (RM-05) : à suivre avec le parent. Aucune suspension
          n&apos;est automatique.
        </p>
        <TableauRetards retards={horsGrace} vide="Aucune commande en retard depuis plus de 7 jours." />
      </section>

      <section className="mt-8">
        <h2 className="texte-titre-2 text-SP1">Versements en échec, période de grâce en cours</h2>
        <TableauRetards retards={enGrace} vide="Aucun versement en échec." />
      </section>
    </div>
  )
}

const formatDate = new Intl.DateTimeFormat("fr-CA", {
  timeZone: "UTC", // dateEcheance est une date sans heure (@db.Date)
  dateStyle: "long",
})

function TableauRetards({ retards, vide }: { retards: CommandeEnRetard[]; vide: string }) {
  if (retards.length === 0) return <p className="mt-2">{vide}</p>
  return (
    <table className="mt-4 w-full text-left text-lg text-SP1">
      <thead>
        <tr className="border-b-2 border-SP2">
          <th className="py-2">Commande</th>
          <th className="py-2">Parent</th>
          <th className="py-2">Montant dû</th>
          <th className="py-2">En retard depuis</th>
        </tr>
      </thead>
      <tbody>
        {retards.map((r) => (
          <tr key={r.commandeId} className="border-b border-SP4">
            <td className="py-2">{r.numero}</td>
            <td className="py-2">
              {r.parent.prenom} {r.parent.nom}
              <br />
              <a href={`mailto:${r.parent.email}`} className="break-all underline">
                {r.parent.email}
              </a>
            </td>
            <td className="py-2">{formaterMontant(r.montantDuCents)}</td>
            <td className="py-2 font-medium">
              {formatDate.format(r.enRetardDepuis)} ({r.jours} j)
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
