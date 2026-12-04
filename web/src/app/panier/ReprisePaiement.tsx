"use client"

import { useState, useTransition } from "react"
import { formaterMontant } from "@/lib/catalogue"
import { reprendrePaiement } from "./actions"

// Commande réservée dont le paiement n'est pas terminé (carte refusée, retour
// depuis Stripe) : les places restent réservées jusqu'à l'expiration (RM-02).
export default function ReprisePaiement({
  numero,
  totalCents,
  heureExpiration,
  paiementAnnule,
}: {
  numero: string
  totalCents: number
  heureExpiration: string
  paiementAnnule: boolean
}) {
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, demarrer] = useTransition()

  function reprendre() {
    setErreur(null)
    demarrer(async () => {
      const r = await reprendrePaiement()
      if (r.ok) window.location.assign(r.url)
      else setErreur(r.message)
    })
  }

  return (
    <section
      aria-labelledby="titre-reprise"
      className="mb-10 rounded-[var(--rayon-carte)] border-2 border-SP5 bg-white px-6 py-6 sm:px-10"
    >
      <h2 id="titre-reprise" className="texte-titre-2 text-SP1">
        {paiementAnnule ? "Le paiement n'a pas été effectué" : "Paiement en attente"}
      </h2>
      {paiementAnnule && (
        <p role="alert" className="mt-2 texte-corps-taille font-bold text-red-700">
          Aucun montant n&apos;a été prélevé (carte refusée ou paiement annulé).
        </p>
      )}
      <p className="mt-2 texte-corps-taille">
        Commande {numero} ({formaterMontant(totalCents)}) : vos places restent réservées
        jusqu&apos;à {heureExpiration}.
      </p>
      <div aria-live="assertive">
        {erreur && (
          <p role="alert" className="mt-2 text-[1.5em] font-bold text-red-700">
            {erreur}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={reprendre}
        disabled={enCours}
        className="texte-titre-2 mt-6 rounded-[var(--rayon-bouton)] bg-SP5 px-10 py-3 text-SP3 transition-colors hover:text-SP4 disabled:cursor-wait disabled:opacity-70"
      >
        {enCours ? "Un instant…" : "Reprendre le paiement"}
      </button>
    </section>
  )
}
