"use client"

import Link from "next/link"
import { useClerk } from "@clerk/nextjs"
import { useActionState, useEffect, useId } from "react"
import {
  classeBoutonAnnuler,
  classeBoutonClair,
  classeCarte,
  classeChamp,
  classeLibelleChamp,
  classeMessageErreur,
} from "@/components/styles-cartes"
import { MOT_CONFIRMATION } from "@/lib/anonymisation"
import { demanderAnonymisation, type EtatAnonymisation } from "./actions"

// US-16 (Loi 25) : deuxième confirmation, le parent tape SUPPRIMER.
export default function FormulaireAnonymisation() {
  const id = useId()
  const { signOut } = useClerk()
  const [etat, action, enCours] = useActionState<EtatAnonymisation, FormData>(demanderAnonymisation, {})

  // Le compte Clerk est supprimé : on ferme la session dans le navigateur.
  // #134 : si sa suppression a échoué, la session est fermée aussi, mais le
  // parent reste sur la page pour lire le message (le rappel remplace la
  // redirection de Clerk).
  useEffect(() => {
    if (etat.termine) void signOut({ redirectUrl: "/" })
    else if (etat.accesNonFerme) void signOut(() => {})
  }, [etat.termine, etat.accesNonFerme, signOut])

  return (
    <form
      action={action}
      noValidate
      aria-labelledby={`${id}-titre`}
      className={`${classeCarte} mx-auto w-full max-w-4xl sm:px-8 sm:py-8`}
    >
      <h1 id={`${id}-titre`} className="texte-titre-1 text-center text-SP3">
        Supprimer mes données
      </h1>

      <div className="mt-6 flex flex-col gap-4 texte-corps-taille text-SP3">
        <p>
          Vos renseignements personnels et ceux de vos enfants seront <strong>remplacés par des valeurs
          neutres</strong> : nom, prénom, courriel, téléphone et dates de naissance. Votre accès au site sera
          fermé.
        </p>
        <p>
          Vos commandes et paiements passés sont conservés, sans votre nom, pour la comptabilité de l&apos;école
          (obligation fiscale).
        </p>
        <p className="font-extrabold">Cette action est définitive.</p>
      </div>

      <label className={`${classeLibelleChamp} mt-6`}>
        Pour confirmer, tapez {MOT_CONFIRMATION} :
        <input
          name="confirmation"
          type="text"
          required
          autoComplete="off"
          aria-invalid={etat.erreur ? true : undefined}
          aria-describedby={etat.erreur ? `${id}-erreur` : undefined}
          className={classeChamp}
        />
      </label>

      <div className="mt-8 flex flex-col gap-6">
        {etat.erreur && (
          <p id={`${id}-erreur`} role="alert" className={`${classeMessageErreur} py-6`}>
            {etat.erreur}
          </p>
        )}
        {etat.termine && (
          <p role="status" className="texte-corps-taille text-SP3">
            Vos données ont été supprimées. Fermeture de votre session…
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-4 sm:gap-8">
          <Link href="/espace-client" className={`${classeBoutonAnnuler} min-w-40 text-center`}>
            Annuler
          </Link>
          <button type="submit" disabled={enCours || etat.termine || etat.accesNonFerme} className={`${classeBoutonClair} min-w-40`}>
            {enCours ? "Un instant…" : "Supprimer mes données"}
          </button>
        </div>
      </div>
    </form>
  )
}
