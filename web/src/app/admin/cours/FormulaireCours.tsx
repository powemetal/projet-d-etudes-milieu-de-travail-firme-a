"use client"

import Link from "next/link"
import { useActionState } from "react"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"
import { JOURS, SAISONS } from "@/lib/validation/cours"

export type ValeursCours = Record<string, string | number | undefined>

type Props = {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>
  valeurs?: ValeursCours
  salles: { salleId: number; nom: string; capacite: number }[]
  professeurs: { professeurId: number; libelle: string }[]
  libelleBouton: string
}

const classe = "rounded border border-marque/40 px-3 py-2 font-normal"

export default function FormulaireCours({
  action,
  valeurs = {},
  salles,
  professeurs,
  libelleBouton,
}: Props) {
  const [etat, formAction, enCours] = useActionState(action, {})

  const champ = (
    nom: string,
    libelle: string,
    type = "text",
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label className="grid gap-1 text-sm font-medium">
      {libelle}
      <input
        name={nom}
        type={type}
        defaultValue={valeurs[nom]}
        required
        className={classe}
        {...extra}
      />
      <span className="text-red-700">{etat.erreurs?.[nom]?.[0]}</span>
    </label>
  )

  const liste = (
    nom: string,
    libelle: string,
    options: { valeur: string | number; texte: string }[],
  ) => (
    <label className="grid gap-1 text-sm font-medium">
      {libelle}
      <select
        name={nom}
        defaultValue={valeurs[nom] ?? ""}
        required
        className={classe}
      >
        <option value="" disabled>
          Choisir…
        </option>
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.texte}
          </option>
        ))}
      </select>
      <span className="text-red-700">{etat.erreurs?.[nom]?.[0]}</span>
    </label>
  )

  return (
    <form action={formAction} className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
      {etat.message && (
        <p role="alert" className="text-sm text-red-700 sm:col-span-2">
          {etat.message}
        </p>
      )}
      {champ("nom", "Nom")}
      {champ("discipline", "Discipline")}
      <label className="grid gap-1 text-sm font-medium sm:col-span-2">
        Description
        <textarea
          name="description"
          defaultValue={valeurs.description}
          required
          rows={3}
          className={classe}
        />
        <span className="text-red-700">{etat.erreurs?.description?.[0]}</span>
      </label>
      <div className="sm:col-span-2">
        {champ("image", "Image (URL ou chemin, ex. /images/ballet.jpg)")}
      </div>
      {liste(
        "jourSemaine",
        "Jour",
        JOURS.map((j) => ({ valeur: j, texte: j.charAt(0) + j.slice(1).toLowerCase() })),
      )}
      {champ("heureDebut", "Heure de début", "time")}
      {champ("dureeMinutes", "Durée (minutes)", "number", { min: 1, step: 1 })}
      {champ("nombreCours", "Nombre de cours", "number", { min: 1, step: 1 })}
      {champ("capacite", "Capacité", "number", { min: 1, step: 1 })}
      {champ("prix", "Prix (en dollars)", "text", { inputMode: "decimal" })}
      {liste(
        "session",
        "Saison",
        SAISONS.map((s) => ({ valeur: s, texte: s.charAt(0) + s.slice(1).toLowerCase() })),
      )}
      {champ("annee", "Année", "number", { min: 2000, max: 2100, step: 1 })}
      {champ("dateDebutSession", "Date de début de session", "date")}
      {liste(
        "salleId",
        "Salle",
        salles.map((s) => ({ valeur: s.salleId, texte: `${s.nom} (${s.capacite} places)` })),
      )}
      {liste(
        "professeurId",
        "Professeur",
        professeurs.map((p) => ({ valeur: p.professeurId, texte: p.libelle })),
      )}
      <div className="flex gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={enCours}
          className="rounded bg-marque px-4 py-2 text-sm font-medium text-white hover:bg-marque-fonce disabled:opacity-60"
        >
          {libelleBouton}
        </button>
        <Link href="/admin/cours" className="px-4 py-2 text-sm text-marque-fonce">
          Annuler
        </Link>
      </div>
    </form>
  )
}
