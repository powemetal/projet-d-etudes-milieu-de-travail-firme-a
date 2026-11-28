"use client"

import { useState } from "react"
import { classeCarte } from "@/components/styles-cartes"
import { ajouterEleve } from "./actions"
import FormulaireEleve from "./FormulaireEleve"

export default function AjoutEleve() {
  const [ouvert, setOuvert] = useState(false)

  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="texte-titre-1 w-full rounded-[var(--rayon-carte)] bg-SP3 px-6 py-6 text-SP1 transition-colors hover:text-SP2"
      >
        Ajouter un enfant
      </button>
    )
  }

  return (
    <section aria-labelledby="titre-ajout-eleve" className={classeCarte}>
      <h3 id="titre-ajout-eleve" className="texte-titre-1 text-center">
        Ajouter un enfant
      </h3>
      <FormulaireEleve
        action={ajouterEleve}
        avecConsentement
        libelleSoumettre="Ajouter cet enfant"
        onSucces={() => setOuvert(false)}
        onAnnuler={() => setOuvert(false)}
      />
    </section>
  )
}
