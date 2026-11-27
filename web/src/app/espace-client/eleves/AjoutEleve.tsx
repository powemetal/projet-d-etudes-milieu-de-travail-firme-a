"use client"

import { useState } from "react"
import { ajouterEleve } from "./actions"
import FormulaireEleve from "./FormulaireEleve"

export default function AjoutEleve() {
  const [ouvert, setOuvert] = useState(false)

  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="w-full rounded-[var(--rayon-bouton)] border-2 border-SP5 px-6 py-3 font-extrabold italic text-SP5 transition-colors hover:bg-SP5 hover:text-SP3"
      >
        <span aria-hidden="true">+ </span>
        Ajouter un enfant
      </button>
    )
  }

  return (
    <section
      aria-labelledby="titre-ajout-eleve"
      className="rounded-[var(--rayon-carte)] border-2 border-SP5 bg-white px-6 py-6"
    >
      <h3 id="titre-ajout-eleve" className="texte-titre-2 text-SP1">
        Ajouter un enfant
      </h3>
      <FormulaireEleve
        action={ajouterEleve}
        avecConsentement
        libelleSoumettre="Ajouter"
        onSucces={() => setOuvert(false)}
        onAnnuler={() => setOuvert(false)}
      />
    </section>
  )
}
