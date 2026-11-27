"use client"

import { useState } from "react"
import BoutonSupprimer from "@/components/BoutonSupprimer"
import { modifierEleve, supprimerEleve } from "./actions"
import FormulaireEleve from "./FormulaireEleve"

export type DonneesCarteEleve = {
  eleveId: number
  prenom: string
  nom: string
  dateNaissanceIso: string // AAAA-MM-JJ, pour le formulaire
  dateNaissanceAffichee: string // format fr-CA, pour l'affichage
  cours: { cle: number; ligne: string; professeur: string; statut: string }[]
}

export default function CarteEleve({ eleve }: { eleve: DonneesCarteEleve }) {
  const [enModification, setEnModification] = useState(false)
  const titreId = `titre-eleve-${eleve.eleveId}`

  return (
    <article
      aria-labelledby={titreId}
      className="rounded-[var(--rayon-carte)] border-2 border-SP5 bg-white px-6 py-6"
    >
      <h3 id={titreId} className="texte-titre-2 text-SP1">
        {eleve.prenom} {eleve.nom}
      </h3>

      {enModification ? (
        <FormulaireEleve
          action={modifierEleve.bind(null, eleve.eleveId)}
          valeurs={{
            prenom: eleve.prenom,
            nom: eleve.nom,
            dateNaissance: eleve.dateNaissanceIso,
          }}
          libelleSoumettre="Enregistrer"
          onSucces={() => setEnModification(false)}
          onAnnuler={() => setEnModification(false)}
        />
      ) : (
        <>
          <p className="mt-2 text-sm">
            Date de naissance : {eleve.dateNaissanceAffichee}
          </p>
          {eleve.cours.length === 0 ? (
            <p className="mt-2 text-sm">Aucun cours</p>
          ) : (
            <ul className="mt-2 text-sm" aria-label={`Cours de ${eleve.prenom}`}>
              {eleve.cours.map((c) => (
                <li key={c.cle}>
                  {c.ligne}
                  <span className="text-xs"> · {c.professeur}</span>
                  <span className="text-xs font-bold"> · {c.statut}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setEnModification(true)}
              className="rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4"
            >
              Mettre à jour
              <span className="sr-only">
                {" "}
                {eleve.prenom} {eleve.nom}
              </span>
            </button>
            <BoutonSupprimer
              action={supprimerEleve.bind(null, eleve.eleveId)}
              confirmation={`Supprimer le profil de ${eleve.prenom} ${eleve.nom}? Cette action est irréversible.`}
            />
          </div>
        </>
      )}
    </article>
  )
}
