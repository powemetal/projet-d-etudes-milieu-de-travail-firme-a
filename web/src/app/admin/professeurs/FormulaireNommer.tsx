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
  // #145 : l'aide est toujours lue avec le champ; l'erreur s'y ajoute au besoin.
  const decritPar = [`${id}-aide`, erreur ? `${id}-erreur` : null].filter(Boolean).join(" ")

  return (
    <form action={formAction} className={`${classeCarte} mt-6 flex max-w-3xl flex-col gap-4`}>
      <div className="flex flex-wrap items-end gap-4">
        <label className={`${classeLibelleChamp} min-w-64 flex-1`}>
          Courriel d&apos;un compte existant
          <input
            name="courriel"
            type="email"
            required
            className={classeChamp}
            aria-invalid={erreur ? true : undefined}
            aria-describedby={decritPar}
          />
        </label>
        <button type="submit" disabled={enCours} className={classeBoutonClair}>
          Nommer professeur
        </button>
      </div>
      <p id={`${id}-aide`} className="texte-corps-taille italic">
        Le professeur crée d&apos;abord son compte sur le site (bouton Connexion, comme un
        parent). Entrez ensuite le courriel de ce compte pour lui donner le rôle de professeur.
        S&apos;il se connecte avec Google ou un autre service, utilisez l&apos;adresse de ce
        service, même si elle diffère de celle qu&apos;il vous a donnée.
      </p>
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
