"use client"

import { useActionState } from "react"
import { nommerProfesseur } from "./actions"

export default function FormulaireNommer() {
  const [etat, formAction, enCours] = useActionState(nommerProfesseur, {})

  return (
    <form action={formAction} className="mt-4 flex max-w-md flex-wrap items-end gap-3">
      <label className="grid flex-1 gap-1 text-sm font-medium">
        Courriel du compte
        <input
          name="courriel"
          type="email"
          required
          className="rounded border border-marque/40 px-3 py-2 font-normal"
        />
      </label>
      <button
        type="submit"
        disabled={enCours}
        className="rounded bg-marque px-4 py-2 text-sm font-medium text-white hover:bg-marque-fonce disabled:opacity-60"
      >
        Nommer professeur
      </button>
      <p role="status" className="basis-full text-[length:calc(var(--text-sm)*1.5)] text-red-700">
        {etat.erreurs?.courriel?.[0]}
        {etat.message}
      </p>
    </form>
  )
}
