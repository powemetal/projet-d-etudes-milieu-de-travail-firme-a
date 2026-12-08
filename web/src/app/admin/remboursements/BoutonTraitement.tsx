"use client"

import { useActionState } from "react"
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
        className={`${danger ? "text-red-700" : "text-marque font-bold"} hover:underline disabled:opacity-60`}
      >
        {enCours ? "Traitement…" : libelle}
      </button>
      {etat && (
        <p role={etat.ok ? "status" : "alert"} className={`mt-1 max-w-xs text-lg ${etat.ok ? "" : "text-red-700"}`}>
          {etat.message}
        </p>
      )}
    </form>
  )
}
