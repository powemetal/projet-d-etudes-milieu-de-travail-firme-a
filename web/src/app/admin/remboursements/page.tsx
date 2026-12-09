import type { Metadata } from "next"
import { classeCarte } from "@/components/styles-cartes"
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
    <div className="flex flex-col gap-10">
      <h1 className="texte-titre-1 text-SP1">Remboursements</h1>
      <p className="texte-corps-italique text-SP1">
        Montant calculé selon la politique de remboursement à la date de la demande : 100 % jusqu&apos;à
        7 jours avant le début de la session, 85 % ensuite jusqu&apos;au 14<sup>e</sup> jour.
      </p>

      {demandes.length === 0 ? (
        <p className="text-center texte-corps-italique text-SP1">Aucune demande de remboursement pour le moment.</p>
      ) : (
        <ul className="flex flex-col gap-10">
          {demandes.map((d) => (
            <li key={d.demandeId}>
              <article className={classeCarte}>
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                  <h2 className="texte-titre-2">
                    {d.inscription.eleve.prenom} {d.inscription.eleve.nom} • {d.inscription.nomCoursSnapshot}
                  </h2>
                  <p className="texte-titre-2">
                    {formaterMontant(d.montantCents)} • {libelleStatutDemande(d.statut)}
                  </p>
                </div>
                <dl className="mt-2 grid gap-x-6 gap-y-1 texte-corps-taille sm:grid-cols-[auto_1fr]">
                  <dt className="font-extrabold italic">Parent</dt>
                  <dd>
                    {d.commande.compte.prenom} {d.commande.compte.nom} ({d.commande.compte.email})
                  </dd>
                  <dt className="font-extrabold italic">Commande</dt>
                  <dd>
                    {d.commande.numero}, demande du {formatDate.format(d.demandeLe)}
                    {d.traiteLe && `, traitée le ${formatDate.format(d.traiteLe)}`}
                  </dd>
                  <dt className="font-extrabold italic">Début du cours</dt>
                  <dd>{formatJour.format(d.inscription.cours.dateDebutSession)}</dd>
                  <dt className="font-extrabold italic">Motif</dt>
                  <dd className="whitespace-pre-line break-words">{d.motif}</dd>
                </dl>

                {d.statut === "DEMANDEE" && (
                  <div className="mt-6 flex flex-wrap justify-end gap-4 sm:gap-8">
                    <BoutonTraitement
                      libelle="Refuser"
                      danger
                      action={refuser.bind(null, d.demandeId)}
                      confirmation="Refuser cette demande de remboursement ?"
                    />
                    <BoutonTraitement
                      libelle="Approuver"
                      action={approuver.bind(null, d.demandeId)}
                      confirmation={`Rembourser ${formaterMontant(d.montantCents)} à ${d.commande.compte.prenom} ${d.commande.compte.nom} par Stripe ?`}
                    />
                  </div>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
