"use client"

import { useActionState, useState } from "react"
import type { EtatFormulaire } from "@/lib/validation/etat-formulaire"
import {
  classeBlocCours,
  classeBoutonClair,
  classeCarte,
  classeMessageErreur,
} from "@/components/styles-cartes"
import { modifierEleve, supprimerEleve } from "./actions"
import FormulaireEleve from "./FormulaireEleve"

export type DonneesCarteEleve = {
  eleveId: number
  prenom: string
  nom: string
  dateNaissanceIso: string // AAAA-MM-JJ, pour le formulaire
  // #139 : étiquette au-dessus du nom, calculée côté serveur (18 ans ou plus = Adulte).
  categorie: "Enfant" | "Adulte"
  // Ligne 1 : « Hip Hop • Jeudi 18h30 • Grande salle • 55 mins »; ligne 2 : professeur et statut.
  cours: { cle: number; titre: string; professeur: string; statut: string }[]
}

// `titulaire` (US-17) : profil élève du titulaire du compte. Rien ne se modifie
// ici : le prénom et le nom se changent dans « Mon profil ».
export default function CarteEleve({
  eleve,
  titulaire = false,
}: {
  eleve: DonneesCarteEleve
  titulaire?: boolean
}) {
  const [enModification, setEnModification] = useState(false)
  const [etatSuppression, supprimer, suppressionEnCours] = useActionState<EtatFormulaire>(
    supprimerEleve.bind(null, eleve.eleveId),
    {},
  )
  const nomComplet = `${eleve.prenom} ${eleve.nom}`
  const titreId = `titre-eleve-${eleve.eleveId}`

  return (
    <article aria-labelledby={titreId} className={classeCarte}>
      <p className="texte-corps-italique">{titulaire ? "Moi" : eleve.categorie}</p>
      <h3 id={titreId} className="texte-titre-2 pr-14">
        {nomComplet}
      </h3>

      {!enModification && (
        <form
          action={supprimer}
          onSubmit={(e) => {
            if (!window.confirm(`Supprimer le profil de ${nomComplet}? Cette action est irréversible.`)) {
              e.preventDefault()
            }
          }}
          className="absolute right-5 top-4"
        >
          <button
            type="submit"
            disabled={suppressionEnCours}
            aria-label={`Supprimer le profil de ${nomComplet}`}
            className="rounded-md p-1 text-SP3 transition-colors hover:text-blanc disabled:opacity-50"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              className="h-10 w-10"
            >
              <path d="M4 4l16 16M20 4L4 20" />
            </svg>
          </button>
        </form>
      )}

      {enModification ? (
        <FormulaireEleve
          action={modifierEleve.bind(null, eleve.eleveId)}
          valeurs={{
            prenom: eleve.prenom,
            nom: eleve.nom,
            dateNaissance: eleve.dateNaissanceIso,
          }}
          titulaire={titulaire}
          libelleSoumettre="Enregistrer"
          onSucces={() => setEnModification(false)}
          onAnnuler={() => setEnModification(false)}
        />
      ) : (
        <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className={classeBlocCours}>
            {eleve.cours.length === 0 ? (
              <p className="font-extrabold italic">Aucun cours</p>
            ) : (
              <ul className="flex flex-col gap-2" aria-label={`Cours de ${eleve.prenom}`}>
                {eleve.cours.map((c) => (
                  <li key={c.cle}>
                    <p className="font-extrabold italic">{c.titre}</p>
                    <p className="italic">
                      {c.professeur}
                      <span className="font-bold not-italic"> · {c.statut}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {!titulaire && (
            <button
              type="button"
              onClick={() => setEnModification(true)}
              className={`${classeBoutonClair} self-end whitespace-nowrap`}
            >
              Mettre à jour<span className="sr-only"> {nomComplet}</span>
            </button>
          )}
        </div>
      )}

      {etatSuppression.message && !enModification && (
        <p role="alert" className={`${classeMessageErreur} mt-4`}>
          {etatSuppression.message}
        </p>
      )}
    </article>
  )
}
