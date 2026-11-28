"use client"

import { useState } from "react"
import { classeCarte } from "@/components/styles-cartes"
import { ajouterTitulaire } from "./actions"
import FormulaireEleve from "./FormulaireEleve"

// US-17 : le titulaire du compte crée son propre profil d'élève. Le prénom et
// le nom viennent du compte; seul le consentement est demandé (Loi 25).
export default function AjoutTitulaire() {
  const [ouvert, setOuvert] = useState(false)

  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="texte-titre-1 w-full rounded-[var(--rayon-carte)] bg-SP3 px-6 py-6 text-SP1 transition-colors hover:text-SP2"
      >
        M&apos;inscrire moi-même
      </button>
    )
  }

  return (
    <section aria-labelledby="titre-ajout-titulaire" className={classeCarte}>
      <h3 id="titre-ajout-titulaire" className="texte-titre-1 text-center">
        M&apos;inscrire moi-même
      </h3>
      <FormulaireEleve
        action={ajouterTitulaire}
        avecConsentement
        titulaire
        libelleSoumettre="Créer mon profil d'élève"
        onSucces={() => setOuvert(false)}
        onAnnuler={() => setOuvert(false)}
      />
    </section>
  )
}
