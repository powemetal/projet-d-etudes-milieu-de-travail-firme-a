"use client"

import { useActionState, useId } from "react"
import { classeBoutonClair, classeChamp, classeLibelleChamp } from "@/components/styles-cartes"
import type { ResultatTraitement } from "@/lib/remboursement-admin.serveur"

type Props = {
  action: (etat: ResultatTraitement | null, formData: FormData) => Promise<ResultatTraitement>
  confirmation: string
  libelle: string
  // Formulaire complet (inscription sans demande) : montant et motif à saisir.
  // Sans inscriptionId : demande existante, seule la référence est demandée.
  inscriptionId?: number
  montantMaxCents?: number
}

// #148 : enregistre un remboursement déjà fait dans le tableau de bord Stripe.
// Le serveur revérifie tout (montant ≤ payé, inscription active, rôle ADMIN).
export default function FormulaireRemboursementManuel({
  action,
  confirmation,
  libelle,
  inscriptionId,
  montantMaxCents,
}: Props) {
  const id = useId()
  const [etat, formAction, enCours] = useActionState(action, null)
  const complet = inscriptionId !== undefined

  return (
    <details className="mt-4">
      <summary className="cursor-pointer underline">{libelle}</summary>
      <form
        action={formAction}
        noValidate
        className="mt-3 flex flex-col gap-4"
        onSubmit={(e) => {
          if (!window.confirm(confirmation)) e.preventDefault()
        }}
      >
        {complet && (
          <>
            <input type="hidden" name="inscriptionId" value={inscriptionId} />
            <label className={classeLibelleChamp}>
              Montant remboursé dans Stripe ($)
              <input
                name="montant"
                inputMode="decimal"
                required
                placeholder={montantMaxCents !== undefined ? (montantMaxCents / 100).toFixed(2) : undefined}
                className={classeChamp}
              />
            </label>
            <label className={classeLibelleChamp}>
              Motif (sans informations médicales)
              <textarea name="motif" required minLength={5} maxLength={500} rows={2} className={classeChamp} />
            </label>
          </>
        )}
        <label className={classeLibelleChamp}>
          Référence du remboursement Stripe (re_…, facultatif)
          <input name="referenceStripe" autoComplete="off" className={classeChamp} />
        </label>
        <button
          type="submit"
          disabled={enCours}
          aria-describedby={etat ? `${id}-resultat` : undefined}
          className={`${classeBoutonClair} self-end`}
        >
          {enCours ? "Traitement…" : "Enregistrer le remboursement"}
        </button>
        {etat && (
          <p
            id={`${id}-resultat`}
            role={etat.ok ? "status" : "alert"}
            className={`rounded-[var(--rayon-bouton)] bg-SP3 px-4 py-2 font-bold ${etat.ok ? "text-SP1" : "text-red-800"}`}
          >
            {etat.message}
          </p>
        )}
      </form>
    </details>
  )
}
