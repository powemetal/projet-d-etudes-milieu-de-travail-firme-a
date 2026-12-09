"use client"

import { useActionState } from "react"
import { classeBoutonAnnuler, classeBoutonClair } from "@/components/styles-cartes"
import type { ResultatTraitement } from "@/lib/remboursement-admin.serveur"

type Props = {
  action: (etat: ResultatTraitement | null) => Promise<ResultatTraitement>
  libelle: string
  confirmation: string
  danger?: boolean
}

// Bouton d'approbation ou de refus, avec confirmation (action irréversible).
export default function BoutonTraitement({ action, libelle, confirmation, danger }: Props) {
  const [etat, formAction, enCours] = useActionState(action, null)

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(confirmation)) e.preventDefault()
      }}
    >
      <button
        type="submit"
        disabled={enCours}
        className={`${danger ? classeBoutonAnnuler : classeBoutonClair} min-w-40 disabled:cursor-wait disabled:opacity-60`}
      >
        {enCours ? "Traitement…" : libelle}
      </button>
      {etat && (
        <p
          role={etat.ok ? "status" : "alert"}
          className={`mt-2 max-w-xs rounded-[var(--rayon-bouton)] bg-SP3 px-4 py-2 font-bold ${etat.ok ? "text-SP1" : "text-red-800"}`}
        >
          {etat.message}
        </p>
      )}
    </form>
  )
}
