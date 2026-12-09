"use client"

import { useActionState, useId } from "react"
import {
  classeBoutonClair,
  classeCarte,
  classeChamp,
  classeErreurChamp,
  classeLibelleChamp,
} from "@/components/styles-cartes"
import { nommerProfesseur } from "./actions"

// Nommer un professeur à partir du courriel d'un compte existant. Carte mauve et
// bouton du thème (#144) : l'ancien bouton, aux couleurs retirées du thème, était blanc sur blanc.
export default function FormulaireNommer() {
  const id = useId()
  const [etat, formAction, enCours] = useActionState(nommerProfesseur, {})
  const erreur = etat.erreurs?.courriel?.[0]

  return (
    <form action={formAction} className={`${classeCarte} mt-6 flex max-w-3xl flex-col gap-4`}>
      <div className="flex flex-wrap items-end gap-4">
        <label className={`${classeLibelleChamp} min-w-64 flex-1`}>
          Courriel du compte
          <input
            name="courriel"
            type="email"
            required
            className={classeChamp}
            aria-invalid={erreur ? true : undefined}
            aria-describedby={erreur ? `${id}-erreur` : undefined}
          />
        </label>
        <button type="submit" disabled={enCours} className={classeBoutonClair}>
          Nommer professeur
        </button>
      </div>
      {erreur && (
        <span id={`${id}-erreur`} className={classeErreurChamp}>
          {erreur}
        </span>
      )}
      {/* Refus (compte introuvable, déjà professeur) en style d'erreur; la
          confirmation reste dans la zone role="status", toujours présente. */}
      {etat.message && !etat.succes && (
        <p role="alert" className={classeErreurChamp}>
          {etat.message}
        </p>
      )}
      <p role="status" className="texte-corps-taille font-bold empty:hidden">
        {etat.succes ? etat.message : null}
      </p>
    </form>
  )
}
