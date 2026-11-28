"use client"

import Link from "next/link"
import { startTransition, useActionState, useId } from "react"
import {
  classeBoutonAnnuler,
  classeBoutonClair,
  classeCarte,
  classeChamp,
  classeErreurChamp,
  classeLibelleChamp,
  classeMessageErreur,
} from "@/components/styles-cartes"
import { enregistrerProfil, type EtatProfil } from "./actions"

type Props = { prenom: string; nom: string; telephone: string; email: string }

// Formulaire des coordonnées du titulaire, au style du formulaire de cours
// (maquette FormulaireCreationCours.png).
export default function FormulaireProfil({ prenom, nom, telephone, email }: Props) {
  const id = useId()
  const [etat, action, enCours] = useActionState<EtatProfil, FormData>(enregistrerProfil, {})

  const erreur = (champ: string) => etat.erreurs?.[champ]?.[0]
  const aErreurs = Object.values(etat.erreurs ?? {}).some((e) => e?.length)

  const champs = [
    { name: "prenom", libelle: "Prénom:", valeur: prenom, type: "text", autoComplete: "given-name" },
    { name: "nom", libelle: "Nom:", valeur: nom, type: "text", autoComplete: "family-name" },
    { name: "telephone", libelle: "Téléphone:", valeur: telephone, type: "tel", autoComplete: "tel" },
  ]

  return (
    <form
      action={action}
      // Soumission manuelle : évite la réinitialisation automatique du formulaire
      // par React, pour que le parent ne perde pas sa saisie en cas d'erreur.
      onSubmit={(e) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        startTransition(() => action(formData))
      }}
      noValidate
      aria-labelledby={`${id}-titre`}
      className={`${classeCarte} mx-auto w-full max-w-4xl sm:px-8 sm:py-8`}
    >
      <h1 id={`${id}-titre`} className="texte-titre-1 text-center text-SP3">
        Mes coordonnées
      </h1>

      <div className="mt-6 grid gap-x-14 gap-y-5 md:grid-cols-2">
        {champs.map((c, i) => (
          <label key={c.name} className={classeLibelleChamp}>
            {c.libelle}
            <input
              name={c.name}
              type={c.type}
              defaultValue={c.valeur}
              required
              maxLength={c.type === "tel" ? 20 : 100}
              autoComplete={c.autoComplete}
              autoFocus={i === 0}
              aria-invalid={erreur(c.name) ? true : undefined}
              aria-describedby={erreur(c.name) ? `${id}-${c.name}-erreur` : undefined}
              className={classeChamp}
            />
            {erreur(c.name) && (
              <span id={`${id}-${c.name}-erreur`} className={classeErreurChamp}>
                {erreur(c.name)}
              </span>
            )}
          </label>
        ))}

        {/* Le courriel est celui du compte de connexion (Clerk) : affiché, non modifiable ici. */}
        <label className={classeLibelleChamp}>
          Courriel:
          <input
            type="email"
            value={email}
            readOnly
            aria-describedby={`${id}-courriel-aide`}
            className={`${classeChamp} cursor-default bg-SP3/60`}
          />
          <span id={`${id}-courriel-aide`} className="text-sm font-normal text-SP3">
            Le courriel est celui de votre compte de connexion.
          </span>
        </label>
      </div>

      <div className="mt-8 flex flex-col gap-6">
        {/* Zone d'erreur : affichée seulement s'il y a un message. */}
        {aErreurs && (
          <p role="alert" className={`${classeMessageErreur} py-6`}>
            Certains champs sont invalides : voir les messages sous les champs.
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-4 sm:gap-8">
          <Link href="/espace-client" className={`${classeBoutonAnnuler} min-w-40 text-center`}>
            Annuler
          </Link>
          <button type="submit" disabled={enCours} className={`${classeBoutonClair} min-w-40`}>
            {enCours ? "Un instant…" : "Enregistrer"}
          </button>
        </div>
      </div>
    </form>
  )
}
