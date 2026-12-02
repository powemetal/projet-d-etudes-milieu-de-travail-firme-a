"use client"

import { useActionState } from "react"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"

type Props = {
  action: (etat: EtatFormulaire) => Promise<EtatFormulaire>
  confirmation: string
  libelle?: string
}

export default function BoutonSupprimer({
  action,
  confirmation,
  libelle = "Supprimer",
}: Props) {
  const [etat, formAction, enCours] = useActionState(action, {})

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
        className="text-red-700 hover:underline disabled:opacity-60"
      >
        {libelle}
      </button>
      {etat.message && (
        <p role="alert" className="mt-1 max-w-xs text-lg text-red-700">
          {etat.message}
        </p>
      )}
    </form>
  )
}
