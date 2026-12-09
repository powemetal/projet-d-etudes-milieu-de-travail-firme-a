"use client"

import Link from "next/link"
import { useActionState } from "react"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"

type Props = {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>
  valeurs?: { nom: string; capacite: number }
  libelleBouton: string
  // Explication affichée sous le champ Capacité (modification d'une salle, #140).
  aideCapacite?: string
}

export default function FormulaireSalle({ action, valeurs, libelleBouton, aideCapacite }: Props) {
  const [etat, formAction, enCours] = useActionState(action, {})

  return (
    <form action={formAction} className="mt-4 grid max-w-md gap-4">
      {etat.message && (
        <p role="alert" className="text-[length:calc(var(--text-sm)*1.5)] text-red-700">
          {etat.message}
        </p>
      )}
      <label className="grid gap-1 text-lg font-medium">
        Nom
        <input
          name="nom"
          defaultValue={valeurs?.nom}
          required
          className="rounded border border-marque/40 px-3 py-2 font-normal"
        />
        <span className="text-[1.5em] text-red-700">{etat.erreurs?.nom?.[0]}</span>
      </label>
      <label className="grid gap-1 text-lg font-medium">
        Capacité
        <input
          name="capacite"
          type="number"
          min={1}
          step={1}
          defaultValue={valeurs?.capacite}
          required
          aria-describedby={aideCapacite ? "aide-capacite" : undefined}
          className="rounded border border-marque/40 px-3 py-2 font-normal"
        />
        {aideCapacite && (
          <span id="aide-capacite" className="text-base font-normal">
            {aideCapacite}
          </span>
        )}
        <span className="text-[1.5em] text-red-700">{etat.erreurs?.capacite?.[0]}</span>
      </label>
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={enCours}
          className="rounded bg-marque px-4 py-2 text-lg font-medium text-white hover:bg-marque-fonce disabled:opacity-60"
        >
          {libelleBouton}
        </button>
        <Link href="/admin/salles" className="px-4 py-2 text-lg text-marque-fonce">
          Annuler
        </Link>
      </div>
    </form>
  )
}
