import type { Metadata } from "next"
import { z } from "zod"
import { classeBoutonClair, classeCarte, classeChamp, classeLibelleChamp } from "@/components/styles-cartes"
import { exigerAdmin } from "@/lib/acces-admin"
import { formaterMontant } from "@/lib/catalogue"
import { libelleStatutDemande } from "@/lib/remboursement"
import {
  lireCommandePourRemboursementManuel,
  listerDemandesRemboursement,
} from "@/lib/remboursement-admin.serveur"
import { approuver, enregistrerManuel, marquerRemboursee, refuser } from "./actions"
import BoutonTraitement from "./BoutonTraitement"
import FormulaireRemboursementManuel from "./FormulaireRemboursementManuel"

export const metadata: Metadata = { title: "Remboursements" }
export const dynamic = "force-dynamic"

const formatDate = new Intl.DateTimeFormat("fr-CA", { dateStyle: "medium", timeZone: "America/Toronto" })
// dateDebutSession est une colonne @db.Date : la lire en UTC pour garder le bon jour.
const formatJour = new Intl.DateTimeFormat("fr-CA", { dateStyle: "medium", timeZone: "UTC" })

// #148 : numéro de commande recherché (?commande=...), tel qu'affiché au parent.
const schemaNumero = z.string().trim().min(1).max(50)

// US-12 (#77). Rôle ADMIN vérifié dans la page même : le layout /admin ne
// suffit pas, il n'est pas réexécuté à chaque navigation (#133, Loi 25).
export default async function Page({ searchParams }: PageProps<"/admin/remboursements">) {
  await exigerAdmin()
  const numero = schemaNumero.safeParse((await searchParams).commande)
  const [demandes, commande] = await Promise.all([
    listerDemandesRemboursement(),
    numero.success ? lireCommandePourRemboursementManuel(numero.data) : null,
  ])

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
                  {d.commande.modePaiement === "VERSEMENTS_MENSUELS" && (
                    <>
                      <dt className="font-extrabold italic">Versements</dt>
                      <dd>
                        Annulation de la commande en versements : approuver arrête l&apos;abonnement Stripe et
                        libère toutes les inscriptions de la commande.
                      </dd>
                    </>
                  )}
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
                      confirmation={
                        d.commande.modePaiement === "VERSEMENTS_MENSUELS"
                          ? `Annuler l'abonnement Stripe (plus de versements futurs) et rembourser ${formaterMontant(d.montantCents)} à ${d.commande.compte.prenom} ${d.commande.compte.nom} ?`
                          : `Rembourser ${formaterMontant(d.montantCents)} à ${d.commande.compte.prenom} ${d.commande.compte.nom} par Stripe ?`
                      }
                    />
                  </div>
                )}
                {d.statut === "APPROUVEE" && d.commande.modePaiement === "VERSEMENTS_MENSUELS" && d.stripeRefundId === null && (
                  <div className="mt-6 flex flex-wrap justify-end gap-4 sm:gap-8">
                    <p className="grow texte-corps-taille">
                      Abonnement annulé, remboursement à reprendre : seul le montant manquant sera remboursé.
                    </p>
                    <BoutonTraitement
                      libelle="Reprendre le remboursement"
                      action={approuver.bind(null, d.demandeId)}
                      confirmation={`Reprendre le remboursement de ${formaterMontant(d.montantCents)} à ${d.commande.compte.prenom} ${d.commande.compte.nom} ? Seul le montant manquant sera remboursé.`}
                    />
                  </div>
                )}
                {d.statut === "DEMANDEE" && (
                  <FormulaireRemboursementManuel
                    libelle="Déjà remboursée dans le tableau de bord Stripe ?"
                    action={marquerRemboursee.bind(null, d.demandeId)}
                    confirmation="Confirmer que ce remboursement a déjà été fait dans Stripe ? La place sera libérée, sans nouveau remboursement."
                  />
                )}
              </article>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="titre-manuel" className="flex flex-col gap-6">
        <h2 id="titre-manuel" className="texte-titre-1 text-SP1">
          Remboursement fait dans Stripe
        </h2>
        <p className="texte-corps-italique text-SP1">
          Un remboursement fait directement dans le tableau de bord Stripe (commande en versements, par
          exemple) ne libère pas la place : enregistrez-le ici avec le numéro de commande.
        </p>
        <form method="get" className={`${classeCarte} flex flex-wrap items-end gap-4`}>
          <label className={`${classeLibelleChamp} grow`}>
            Numéro de commande
            <input
              name="commande"
              required
              defaultValue={numero.success ? numero.data : ""}
              autoComplete="off"
              className={classeChamp}
            />
          </label>
          <button type="submit" className={classeBoutonClair}>
            Rechercher
          </button>
        </form>

        {numero.success && !commande && (
          <p role="alert" className="text-center texte-corps-italique text-SP1">
            Aucune commande ne porte le numéro {numero.data}.
          </p>
        )}
        {commande && (
          <article className={classeCarte}>
            <h3 className="texte-titre-2">
              Commande {commande.numero} • {commande.compte.prenom} {commande.compte.nom} ({commande.compte.email})
            </h3>
            {commande.modePaiement === "VERSEMENTS_MENSUELS" && commande.remboursable && (
              <p className="mt-2 font-bold">
                Commande en versements : arrêtez aussi l&apos;abonnement dans Stripe, sinon les prochains
                versements seront prélevés.
              </p>
            )}
            {!commande.remboursable || commande.inscriptions.length === 0 ? (
              <p className="mt-4">Aucune inscription active dans cette commande.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-6">
                {commande.inscriptions.map((i) => (
                  <li key={i.inscriptionId}>
                    <p className="font-bold">
                      {i.eleve.prenom} {i.eleve.nom} • {i.nomCoursSnapshot} • payé{" "}
                      {formaterMontant(i.montantPayeCents)}
                    </p>
                    {i.demandeEnCours ? (
                      <p>Une demande du parent est en cours : traitez-la dans la liste ci-dessus.</p>
                    ) : (
                      <FormulaireRemboursementManuel
                        libelle="Enregistrer un remboursement pour cette inscription"
                        action={enregistrerManuel}
                        inscriptionId={i.inscriptionId}
                        montantMaxCents={i.montantPayeCents}
                        confirmation={`Enregistrer le remboursement de ${i.eleve.prenom} ${i.eleve.nom} pour ${i.nomCoursSnapshot} ? L'inscription sera marquée remboursée et la place libérée.`}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </article>
        )}
      </section>
    </div>
  )
}
