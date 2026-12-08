import type { Metadata } from "next"
import { exigerAdmin } from "@/lib/acces-admin"
import { formaterMontant } from "@/lib/catalogue"
import { libelleStatutDemande } from "@/lib/remboursement"
import { listerDemandesRemboursement } from "@/lib/remboursement-admin.serveur"
import { approuver, refuser } from "./actions"
import BoutonTraitement from "./BoutonTraitement"

export const metadata: Metadata = { title: "Remboursements" }
export const dynamic = "force-dynamic"

const formatDate = new Intl.DateTimeFormat("fr-CA", { dateStyle: "medium", timeZone: "America/Toronto" })
// dateDebutSession est une colonne @db.Date : la lire en UTC pour garder le bon jour.
const formatJour = new Intl.DateTimeFormat("fr-CA", { dateStyle: "medium", timeZone: "UTC" })

// US-12 (#77). Rôle ADMIN vérifié dans la page même : le layout /admin ne
// suffit pas, il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page() {
  await exigerAdmin()
  const demandes = await listerDemandesRemboursement()

  return (
    <div>
      <h1 className="text-2xl font-bold text-marque">Remboursements</h1>
      <p className="mt-2">
        Montant calculé selon la politique de remboursement à la date de la demande : 100 % jusqu&apos;à
        7 jours avant le début de la session, 85 % ensuite jusqu&apos;au 14<sup>e</sup> jour.
      </p>

      {demandes.length === 0 ? (
        <p className="mt-6">Aucune demande de remboursement pour le moment.</p>
      ) : (
        <table className="mt-6 w-full text-left text-lg">
          <thead>
            <tr className="border-b border-accent">
              <th className="py-2">Demande</th>
              <th className="py-2">Parent</th>
              <th className="py-2">Élève et cours</th>
              <th className="py-2">Motif</th>
              <th className="py-2">Montant</th>
              <th className="py-2">Statut</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {demandes.map((d) => (
              <tr key={d.demandeId} className="border-b border-accent/60 align-top">
                <td className="py-2">
                  {formatDate.format(d.demandeLe)}
                  <br />
                  {d.commande.numero}
                </td>
                <td className="py-2">
                  {d.commande.compte.prenom} {d.commande.compte.nom}
                  <br />
                  {d.commande.compte.email}
                </td>
                <td className="py-2">
                  {d.inscription.eleve.prenom} {d.inscription.eleve.nom}
                  <br />
                  {d.inscription.nomCoursSnapshot} (début : {formatJour.format(d.inscription.cours.dateDebutSession)})
                </td>
                <td className="max-w-xs whitespace-pre-line break-words py-2">{d.motif}</td>
                <td className="py-2">{formaterMontant(d.montantCents)}</td>
                <td className="py-2">
                  {libelleStatutDemande(d.statut)}
                  {d.traiteLe && (
                    <>
                      <br />
                      {formatDate.format(d.traiteLe)}
                    </>
                  )}
                </td>
                <td className="py-2">
                  {d.statut === "DEMANDEE" ? (
                    <div className="flex flex-col gap-2">
                      <BoutonTraitement
                        libelle="Approuver"
                        action={approuver.bind(null, d.demandeId)}
                        confirmation={`Rembourser ${formaterMontant(d.montantCents)} à ${d.commande.compte.prenom} ${d.commande.compte.nom} par Stripe ?`}
                      />
                      <BoutonTraitement
                        libelle="Refuser"
                        danger
                        action={refuser.bind(null, d.demandeId)}
                        confirmation="Refuser cette demande de remboursement ?"
                      />
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
