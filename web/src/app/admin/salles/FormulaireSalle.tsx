"use client"

import Link from "next/link"
import { useActionState, useId } from "react"
import {
  classeBoutonAnnuler,
  classeBoutonClair,
  classeCarte,
  classeChamp,
  classeErreurChamp,
  classeLibelleChamp,
  classeMessageErreur,
} from "@/components/styles-cartes"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"

type Props = {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>
  valeurs?: { nom: string; capacite: number }
  titre: string
  libelleBouton: string
}

// Formulaire de création et de modification d'une salle, sur le modèle de
// FormulaireCours (carte mauve, champs et boutons du thème, #144).
export default function FormulaireSalle({ action, valeurs, titre, libelleBouton }: Props) {
  const id = useId()
  const [etat, formAction, enCours] = useActionState(action, {})

  const erreur = (nom: "nom" | "capacite") => etat.erreurs?.[nom]?.[0]
  const attributsErreur = (nom: "nom" | "capacite") => ({
    "aria-invalid": erreur(nom) ? true : undefined,
    "aria-describedby": erreur(nom) ? `${id}-${nom}-erreur` : undefined,
  })
  const messageChamp = (nom: "nom" | "capacite") =>
    erreur(nom) && (
      <span id={`${id}-${nom}-erreur`} className={classeErreurChamp}>
        {erreur(nom)}
      </span>
    )

  return (
    <form
      action={formAction}
      aria-labelledby={`${id}-titre`}
      className={`${classeCarte} mx-auto flex w-full max-w-2xl flex-col gap-5 sm:px-8 sm:py-8`}
    >
      <h1 id={`${id}-titre`} className="texte-titre-1 text-center text-SP3">
        {titre}
      </h1>
      <label className={classeLibelleChamp}>
        Nom
        <input
          name="nom"
          defaultValue={valeurs?.nom}
          required
          className={classeChamp}
          {...attributsErreur("nom")}
        />
        {messageChamp("nom")}
      </label>
      <label className={classeLibelleChamp}>
        Capacité
        <input
          name="capacite"
          type="number"
          min={1}
          step={1}
          defaultValue={valeurs?.capacite}
          required
          className={classeChamp}
          {...attributsErreur("capacite")}
        />
        {messageChamp("capacite")}
      </label>
      {etat.message && (
        <p role="alert" className={classeMessageErreur}>
          {etat.message}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-4 pt-2 sm:gap-8">
        <Link href="/admin/salles" className={`${classeBoutonAnnuler} min-w-40 text-center`}>
          Annuler
        </Link>
        <button type="submit" disabled={enCours} className={`${classeBoutonClair} min-w-40`}>
          {libelleBouton}
        </button>
      </div>
    </form>
  )
}
