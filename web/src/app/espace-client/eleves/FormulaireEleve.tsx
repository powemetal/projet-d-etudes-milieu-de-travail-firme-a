"use client"

import { startTransition, useActionState, useId } from "react"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"
import { classeBoutonAnnuler, classeBoutonClair, classeMessageErreur } from "@/components/styles-cartes"

export const TEXTE_CONSENTEMENT =
  "Je consens à ce que Studio Pirouette conserve le prénom, le nom et la date de naissance de mon enfant afin de l'inscrire aux cours. Responsable de la protection des renseignements personnels : la directrice générale."

type Props = {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>
  // Valeurs initiales (modification); dateNaissance au format AAAA-MM-JJ.
  valeurs?: { prenom: string; nom: string; dateNaissance: string }
  avecConsentement?: boolean
  libelleSoumettre: string
  onSucces: () => void
  onAnnuler: () => void
}

// Style de la maquette FormulaireCreationCours.png, arrondi comme les cartes de l'espace client.
const classeLibelle = "flex flex-col gap-2 text-lg font-extrabold italic text-SP3"
const classeChamp =
  "rounded-[var(--rayon-bouton)] bg-SP3 px-4 py-3 text-base font-normal not-italic text-SP1 outline-none focus-visible:ring-4 focus-visible:ring-SP4 aria-[invalid=true]:ring-4 aria-[invalid=true]:ring-red-300"

function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10)
}

export default function FormulaireEleve({
  action,
  valeurs,
  avecConsentement = false,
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
      <span id={`${id}-${champ}-erreur`} role="alert" className="text-sm font-bold not-italic text-red-200">
        {erreurs(champ)?.join(" ")}
      </span>
    )

  const champs = [
    { name: "prenom", libelle: "Prénom", type: "text", valeur: valeurs?.prenom },
    { name: "nom", libelle: "Nom", type: "text", valeur: valeurs?.nom },
    {
      name: "dateNaissance",
      libelle: "Date de naissance",
      type: "date",
      valeur: valeurs?.dateNaissance,
    },
  ]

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
            <span>{TEXTE_CONSENTEMENT}</span>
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
