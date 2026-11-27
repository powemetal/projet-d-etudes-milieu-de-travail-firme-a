"use client"

import Link from "next/link"
import { useActionState } from "react"
import { enregistrerProfil, type EtatProfil } from "./actions"

type Props = { prenom: string; nom: string; telephone: string }

export default function FormulaireProfil({ prenom, nom, telephone }: Props) {
  const [etat, action, enCours] = useActionState<EtatProfil, FormData>(
    enregistrerProfil,
    {},
  )
  const champs = [
    { name: "prenom", libelle: "Prénom", valeur: prenom, type: "text" },
    { name: "nom", libelle: "Nom", valeur: nom, type: "text" },
    { name: "telephone", libelle: "Téléphone", valeur: telephone, type: "tel" },
  ]

  return (
    <form action={action} className="mt-6 flex max-w-md flex-col gap-4">
      {champs.map((c) => (
        <label key={c.name} className="flex flex-col gap-1 text-sm font-medium">
          {c.libelle}
          <input
            name={c.name}
            type={c.type}
            defaultValue={c.valeur}
            required
            className="rounded border-2 border-SP3 bg-blanc px-3 py-2 font-normal"
          />
          {etat.erreurs?.[c.name]?.map((e) => (
            <span key={e} role="alert" className="text-xs text-red-700">
              {e}
            </span>
          ))}
        </label>
      ))}
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={enCours}
          className="rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4 disabled:opacity-60"
        >
          Enregistrer
        </button>
        <Link href="/espace-client" className="text-sm hover:text-SP2">
          Annuler
        </Link>
      </div>
    </form>
  )
}
