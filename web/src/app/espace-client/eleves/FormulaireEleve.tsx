"use client"

import { startTransition, useActionState, useId } from "react"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"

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

const classeChamp = "rounded border border-SP5 bg-white px-3 py-2 font-normal"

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
      <span id={`${id}-${champ}-erreur`} role="alert" className="text-xs text-red-700">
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
      className="mt-4 flex max-w-md flex-col gap-4"
    >
      {champs.map((c, i) => (
        <label key={c.name} className="flex flex-col gap-1 text-sm font-medium">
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
        <div className="flex flex-col gap-1">
          <label className="flex gap-2 text-sm">
            <input
              name="consentement"
              type="checkbox"
              required
              aria-invalid={erreurs("consentement") ? true : undefined}
              aria-describedby={aideErreur("consentement")}
            />
            <span>{TEXTE_CONSENTEMENT}</span>
          </label>
          {messagesErreur("consentement")}
        </div>
      )}

      {etat.message && (
        <p role="alert" className="text-xs text-red-700">
          {etat.message}
        </p>
      )}

      <div className="flex flex-wrap gap-4">
        <button
          type="submit"
          disabled={enCours}
          className="rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4 disabled:opacity-60"
        >
          {libelleSoumettre}
        </button>
        <button
          type="button"
          onClick={onAnnuler}
          className="rounded-[var(--rayon-bouton)] border-2 border-SP5 px-6 py-3 font-extrabold italic text-SP5 transition-colors hover:bg-SP5 hover:text-SP3"
        >
          Annuler
        </button>
      </div>
    </form>
  )
}
