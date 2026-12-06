"use client"

import { startTransition, useActionState, useId } from "react"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"
import {
  classeBoutonAnnuler,
  classeBoutonClair,
  classeChamp,
  classeErreurChamp,
  classeLibelleChamp as classeLibelle,
  classeMessageErreur,
} from "@/components/styles-cartes"

export const TEXTE_CONSENTEMENT =
  "Je consens à ce que Studio Pirouette conserve le prénom, le nom et la date de naissance de la personne que j'inscris afin de l'inscrire aux cours. Responsable de la protection des renseignements personnels : la directrice générale."

// US-17 : le titulaire s'inscrit lui-même. Loi 25 : fin de l'utilisation,
// personnes qui y ont accès, droit de retrait et responsable (art. 8).
export const TEXTE_CONSENTEMENT_TITULAIRE =
  "Je consens à ce que Studio Pirouette utilise le prénom et le nom de mon compte pour m'inscrire aux cours. Ils sont communiqués au professeur de chaque cours. Aucun autre renseignement n'est recueilli. Je peux supprimer ce profil tant qu'il n'a aucune inscription. Responsable de la protection des renseignements personnels : la directrice générale."

type Props = {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>
  // Valeurs initiales (modification); dateNaissance au format AAAA-MM-JJ.
  valeurs?: { prenom: string; nom: string; dateNaissance: string }
  avecConsentement?: boolean
  // Titulaire du compte (US-17) : aucun champ, seulement le consentement.
  titulaire?: boolean
  libelleSoumettre: string
  onSucces: () => void
  onAnnuler: () => void
}

function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10)
}

export default function FormulaireEleve({
  action,
  valeurs,
  avecConsentement = false,
  titulaire = false,
  libelleSoumettre,
  onSucces,
  onAnnuler,
}: Props) {
  const id = useId()
  const [etat, formAction, enCours] = useActionState(
    async (precedent: EtatFormulaire, formData: FormData) => {
      const resultat = await action(precedent, formData)
      if (!resultat.erreurs && !resultat.message) onSucces()
      return resultat
    },
    {},
  )

  const erreurs = (champ: string) => etat.erreurs?.[champ]
  const aideErreur = (champ: string) =>
    erreurs(champ) ? `${id}-${champ}-erreur` : undefined
  const messagesErreur = (champ: string) =>
    erreurs(champ) && (
      <span id={`${id}-${champ}-erreur`} role="alert" className={classeErreurChamp}>
        {erreurs(champ)?.join(" ")}
      </span>
    )

  const tousLesChamps = [
    { name: "prenom", libelle: "Prénom", type: "text", valeur: valeurs?.prenom },
    { name: "nom", libelle: "Nom", type: "text", valeur: valeurs?.nom },
    {
      name: "dateNaissance",
      libelle: "Date de naissance",
      type: "date",
      valeur: valeurs?.dateNaissance,
    },
  ]
  const champs = titulaire ? [] : tousLesChamps

  return (
    <form
      action={formAction}
      // Soumission manuelle : évite la réinitialisation automatique du formulaire
      // par React, pour que le parent ne perde pas sa saisie en cas d'erreur.
      onSubmit={(e) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        startTransition(() => formAction(formData))
      }}
      noValidate
      className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2"
    >
      {champs.map((c, i) => (
        <label key={c.name} className={classeLibelle}>
          {c.libelle}
          <input
            name={c.name}
            type={c.type}
            defaultValue={c.valeur}
            required
            autoFocus={i === 0}
            maxLength={c.type === "text" ? 100 : undefined}
            min={c.type === "date" ? "1900-01-01" : undefined}
            max={c.type === "date" ? aujourdhui() : undefined}
            aria-invalid={erreurs(c.name) ? true : undefined}
            aria-describedby={aideErreur(c.name)}
            className={classeChamp}
          />
          {messagesErreur(c.name)}
        </label>
      ))}

      {avecConsentement && (
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="flex gap-3 italic">
            <input
              name="consentement"
              type="checkbox"
              required
              aria-invalid={erreurs("consentement") ? true : undefined}
              aria-describedby={aideErreur("consentement")}
              className="mt-1 h-5 w-5 shrink-0 accent-SP3"
            />
            <span>{titulaire ? TEXTE_CONSENTEMENT_TITULAIRE : TEXTE_CONSENTEMENT}</span>
          </label>
          {messagesErreur("consentement")}
        </div>
      )}

      {etat.message && (
        <p role="alert" className={`${classeMessageErreur} sm:col-span-2`}>
          {etat.message}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-4 sm:col-span-2">
        <button type="button" onClick={onAnnuler} className={classeBoutonAnnuler}>
          Annuler
        </button>
        <button type="submit" disabled={enCours} className={classeBoutonClair}>
          {enCours ? "Un instant…" : libelleSoumettre}
        </button>
      </div>
    </form>
  )
}
