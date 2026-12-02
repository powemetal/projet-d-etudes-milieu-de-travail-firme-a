"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { formaterMontant } from "@/lib/catalogue"
import { passerALaCaisse, retirerDuPanier } from "./actions"

export type ArticleAffiche = {
  inscriptionId: number
  participant: string
  nomCours: string
  horaire: string
  prixCents: number
}

type Montants = {
  rabaisCents: number
  sousTotalApresRabaisCents: number
  tpsCents: number
  tvqCents: number
  totalCents: number
}

// Affichage seulement : tous les montants sont calculés par le serveur (RM-09),
// et les actions ne reçoivent que des identifiants.
export default function PanneauPanier({
  compte,
  articles,
  rabaisPourcentage,
  montants,
}: {
  compte: { nom: string; email: string }
  articles: ArticleAffiche[]
  rabaisPourcentage: number | null
  montants: Montants
}) {
  const router = useRouter()
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, demarrer] = useTransition()

  function retirer(a: ArticleAffiche) {
    setErreur(null)
    demarrer(async () => {
      const r = await retirerDuPanier(a.inscriptionId)
      if (!r.ok) setErreur(r.message)
    })
  }

  // Réserve les places (RM-01, RM-02) puis mène à la confirmation.
  // La redirection vers Stripe Checkout se branchera ici avec US-07 (#66).
  function payer() {
    setErreur(null)
    demarrer(async () => {
      const r = await passerALaCaisse()
      if (r.ok) router.push(`/panier/confirmation?commande=${r.commandeId}`)
      else setErreur(r.message)
    })
  }

  return (
    <>
      <div className="grid overflow-hidden rounded-[var(--rayon-carte)] lg:grid-cols-[46fr_54fr]">
        <section
          aria-labelledby="titre-infos"
          className="flex flex-col bg-SP1 px-6 py-8 sm:px-12 sm:py-12"
        >
          <h2 id="titre-infos" className="texte-titre-2 text-SP4">
            Informations de paiement :
          </h2>
          <dl className="mt-8 flex flex-col gap-6 texte-corps-italique text-SP3">
            <div>
              <dt className="font-extrabold text-SP4">Compte :</dt>
              <dd>{compte.nom}</dd>
              <dd className="break-all">{compte.email}</dd>
            </div>
            <div>
              <dt className="font-extrabold text-SP4">Réservation :</dt>
              <dd>Au paiement, vos places sont réservées pendant 30 minutes.</dd>
            </div>
            <div>
              <dt className="font-extrabold text-SP4">Politique de remboursement :</dt>
              <dd>7 jours ou plus avant le début de la session : 100 %</dd>
              <br></br>
              <dd>Jusqu&apos;à 14 jours après le début : 85 %</dd>
              <br></br>
              <dd>Plus de 14 jours après le début : aucun remboursement</dd>
            </div>
          </dl>

          {/* Espace réservé aux messages d'erreur : invisible tant qu'il est vide. */}
          <div
            aria-live="assertive"
            className="mt-auto flex min-h-24 items-center justify-center pt-8 text-center"
          >
            {erreur && (
              <p role="alert" className="text-[1.5em] font-bold text-red-300">
                {erreur}
              </p>
            )}
          </div>
        </section>

        <section
          aria-labelledby="titre-articles"
          className="flex flex-col gap-8 bg-SP4 px-6 py-8 sm:px-12 sm:py-12"
        >
          <h2 id="titre-articles" className="sr-only">
            Inscriptions dans le panier
          </h2>
          <ul className="flex flex-col gap-8">
            {articles.map((a) => (
              <li
                key={a.inscriptionId}
                className="relative rounded-[var(--rayon-carte)] bg-gradient-to-b from-SP2 to-SP5 px-6 py-4 text-SP3"
              >
                <p className="texte-corps-italique">Participant</p>
                <p className="texte-titre-2 pr-12">{a.participant}</p>
                <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4">
                  <div>
                    <p className="texte-corps-italique">Cours</p>
                    <p className="texte-titre-2">{a.nomCours}</p>
                  </div>
                  <p className="text-right texte-corps-italique">
                    {a.horaire}
                    <br />
                    {formaterMontant(a.prixCents)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => retirer(a)}
                  disabled={enCours}
                  aria-label={`Retirer ${a.nomCours} pour ${a.participant}`}
                  className="absolute right-5 top-4 rounded-md p-1 text-SP3 transition-colors hover:text-blanc disabled:opacity-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                    className="h-10 w-10"
                  >
                    <path d="M4 4l16 16M20 4L4 20" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>

          {rabaisPourcentage !== null && (
            <div className="flex min-h-36 flex-col justify-between rounded-[var(--rayon-carte)] bg-gradient-to-b from-SP2 to-SP5 px-6 py-4 text-SP3">
              <p className="texte-titre-2">Rabais fratrie (2 enfants ou plus)</p>
              <p className="text-right texte-corps-italique">
                Rabais de {rabaisPourcentage}%
                <br />
                {formaterMontant(-montants.rabaisCents)}
              </p>
            </div>
          )}

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 bg-SP3 px-6 py-6 texte-corps-italique text-SP1 sm:px-10">
            <Ligne libelle="Sous-total :" cents={montants.sousTotalApresRabaisCents} />
            <Ligne libelle="TPS (5%) :" cents={montants.tpsCents} />
            <Ligne libelle="TVQ (9,975%) :" cents={montants.tvqCents} />
            <Ligne libelle="TOTAL :" cents={montants.totalCents} gras />
          </dl>
        </section>
      </div>

      <div className="mt-12 flex flex-col-reverse gap-4 sm:flex-row sm:justify-end sm:gap-10">
        <Link
          href="/cours"
          className="texte-titre-1 rounded-[var(--rayon-bouton)] bg-SP3 px-12 py-4 text-center text-SP1 transition-colors hover:text-SP2 sm:min-w-[16rem]"
        >
          Annuler
        </Link>
        <button
          type="button"
          onClick={payer}
          disabled={enCours}
          className="texte-titre-1 rounded-[var(--rayon-bouton)] bg-SP5 px-12 py-4 text-SP3 transition-colors hover:text-SP4 disabled:cursor-wait disabled:opacity-70 sm:min-w-[16rem]"
        >
          {enCours ? "Un instant…" : "Payer"}
        </button>
      </div>
    </>
  )
}

function Ligne({ libelle, cents, gras = false }: { libelle: string; cents: number; gras?: boolean }) {
  const classe = gras ? "mt-2 font-extrabold" : ""
  return (
    <>
      <dt className={`text-right ${classe}`}>{libelle}</dt>
      <dd className={`text-right ${classe}`}>{formaterMontant(cents)}</dd>
    </>
  )
}
