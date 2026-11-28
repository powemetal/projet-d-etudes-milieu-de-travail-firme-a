"use client"

import Link from "next/link"
import { startTransition, useActionState, useId, useState } from "react"
import {
  classeBoutonAnnuler,
  classeBoutonClair,
  classeCarte,
  classeChamp,
  classeErreurChamp,
  classeLibelleChamp,
  classeMessageErreur,
} from "@/components/styles-cartes"
import { formaterJour, formaterSaison } from "@/lib/catalogue"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"
import { JOURS, SAISONS } from "@/lib/validation/cours"

export type ValeursCours = Record<string, string | number | undefined>

type Props = {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>
  valeurs?: ValeursCours
  salles: { salleId: number; nom: string; capacite: number }[]
  professeurs: { professeurId: number; libelle: string }[]
  titre: string
  libelleBouton: string
}

type Option = { valeur: string | number; texte: string }

// Formulaire de création et de modification d'un cours (maquette FormulaireCreationCours.png).
export default function FormulaireCours({
  action,
  valeurs = {},
  salles,
  professeurs,
  titre,
  libelleBouton,
}: Props) {
  const id = useId()
  const [etat, formAction, enCours] = useActionState(action, {})
  const [image, setImage] = useState(String(valeurs.image ?? ""))
  const [imageInvalide, setImageInvalide] = useState(false)

  const erreur = (nom: string) => etat.erreurs?.[nom]?.[0]
  const aErreurs = Object.values(etat.erreurs ?? {}).some((e) => e?.length)
  const messageGeneral =
    etat.message ?? (aErreurs ? "Certains champs sont invalides : voir les messages sous les champs." : null)

  // Attributs communs : valeur initiale, état d'erreur et message associé.
  const attributs = (nom: string) => ({
    id: `${id}-${nom}`,
    name: nom,
    defaultValue: valeurs[nom] ?? "",
    required: true,
    "aria-invalid": erreur(nom) ? true : undefined,
    "aria-describedby": erreur(nom) ? `${id}-${nom}-erreur` : undefined,
  })

  const messageChamp = (nom: string) =>
    erreur(nom) && (
      <span id={`${id}-${nom}-erreur`} className={classeErreurChamp}>
        {erreur(nom)}
      </span>
    )

  const champ = (
    nom: string,
    libelle: string,
    type = "text",
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label className={classeLibelleChamp}>
      {libelle}
      <input type={type} className={classeChamp} {...attributs(nom)} {...extra} />
      {messageChamp(nom)}
    </label>
  )

  const liste = (nom: string, libelle: string, options: Option[]) => (
    <label className={classeLibelleChamp}>
      {libelle}
      <span className="relative">
        <select className={`${classeChamp} appearance-none pr-12`} {...attributs(nom)}>
          <option value="" disabled>
            Choisir…
          </option>
          {options.map((o) => (
            <option key={o.valeur} value={o.valeur}>
              {o.texte}
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 20 12"
          fill="currentColor"
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 h-3 w-5 -translate-y-1/2 text-SP1"
        >
          <path d="M0 0h20L10 12Z" />
        </svg>
      </span>
      {messageChamp(nom)}
    </label>
  )

  return (
    <form
      action={formAction}
      // Soumission manuelle : évite la réinitialisation automatique du formulaire
      // par React, pour que l'admin ne perde pas sa saisie en cas d'erreur.
      onSubmit={(e) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        startTransition(() => formAction(formData))
      }}
      noValidate
      aria-labelledby={`${id}-titre`}
      className={`${classeCarte} mx-auto w-full max-w-5xl sm:px-8 sm:py-8`}
    >
      <h1 id={`${id}-titre`} className="texte-titre-1 text-center text-SP3">
        {titre}
      </h1>

      <div className="mt-6 grid gap-x-14 gap-y-5 md:grid-cols-2">
        {/* Colonne de gauche : identité du cours, local, professeur, image. */}
        <div className="flex flex-col gap-5">
          {champ("nom", "Nom:", "text", { maxLength: 100 })}
          {champ("discipline", "Discipline:", "text", { maxLength: 100 })}
          {champ("description", "Courte description:")}
          {liste(
            "salleId",
            "Local:",
            salles.map((s) => ({ valeur: s.salleId, texte: `${s.nom} (${s.capacite} places)` })),
          )}
          {liste(
            "professeurId",
            "Professeur attitré:",
            professeurs.map((p) => ({ valeur: p.professeurId, texte: p.libelle })),
          )}
          {champ("image", "Image:", "text", {
            placeholder: "/images/cours/ballet.jpg ou https://…",
            onChange: (e) => {
              setImage(e.target.value.trim())
              setImageInvalide(false)
            },
          })}
          {image && (
            <figure className="flex flex-col items-center gap-2">
              <figcaption className="text-sm text-SP3">Image sélectionnée:</figcaption>
              {imageInvalide ? (
                <p className="text-sm italic text-SP3">Aperçu indisponible pour cette adresse.</p>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image}
                  alt=""
                  onError={() => setImageInvalide(true)}
                  className="aspect-[3/2] w-full max-w-md rounded-[var(--rayon-bouton)] object-cover"
                />
              )}
            </figure>
          )}
        </div>

        {/* Colonne de droite : horaire, places, session, prix, puis erreurs et boutons. */}
        <div className="flex flex-col gap-5">
          {liste(
            "jourSemaine",
            "Journée:",
            JOURS.map((j) => ({ valeur: j, texte: formaterJour(j) })),
          )}
          <div className="grid grid-cols-2 gap-x-8 gap-y-5">
            {champ("heureDebut", "Heure:", "time")}
            {champ("dureeMinutes", "Durée (mins):", "number", { min: 1, step: 1 })}
            {champ("nombreCours", "Nbr. de cours:", "number", { min: 1, step: 1 })}
            {champ("capacite", "Nbr. de places:", "number", { min: 1, step: 1 })}
          </div>
          {liste(
            "session",
            "Session:",
            SAISONS.map((s) => ({ valeur: s, texte: formaterSaison(s) })),
          )}
          <div className="grid grid-cols-2 gap-x-8 gap-y-5">
            {champ("annee", "Année:", "number", { min: 2000, max: 2100, step: 1 })}
            {champ("prix", "Prix:", "text", { inputMode: "decimal", placeholder: "45,00" })}
          </div>
          {/* Absent de la maquette, mais obligatoire : sert à la politique de remboursement (RM-07). */}
          {champ("dateDebutSession", "Début de la session:", "date")}

          <div className="mt-auto flex flex-col gap-6 pt-4">
            {/* Zone d'erreur : affichée seulement s'il y a un message. */}
            {messageGeneral && (
              <p role="alert" className={`${classeMessageErreur} py-6`}>
                {messageGeneral}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-4 sm:gap-8">
              <Link href="/admin/cours" className={`${classeBoutonAnnuler} min-w-40 text-center`}>
                Annuler
              </Link>
              <button type="submit" disabled={enCours} className={`${classeBoutonClair} min-w-40`}>
                {enCours ? "Un instant…" : libelleBouton}
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
