"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { ajouterAuPanier } from "@/app/panier/actions"

type Props = {
  eleveId: number
  coursId: number
  prenomEleve: string
  nomCours: string
  complet: boolean
}

type Retour = { ok: true } | { ok: false; message: string } | null

// Ajoute le cours au panier pour l'enfant choisi (#64). Le serveur revérifie
// tout : appartenance de l'élève, places (RM-01) et doublons. Un cours complet
// n'a pas de bouton : la carte affiche déjà « Complet ».
export default function BoutonAjoutPanier({
  eleveId,
  coursId,
  prenomEleve,
  nomCours,
  complet,
}: Props) {
  const [retour, setRetour] = useState<Retour>(null)
  const [enCours, demarrer] = useTransition()

  if (complet) return null

  function ajouter() {
    setRetour(null)
    demarrer(async () => {
      setRetour(await ajouterAuPanier(eleveId, coursId))
    })
  }

  return (
    <div className="mt-2 flex flex-col gap-1">
      <button
        type="button"
        onClick={ajouter}
        disabled={enCours}
        className="rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4 disabled:opacity-60"
      >
        Inscrire {prenomEleve}
        <span className="sr-only"> au cours {nomCours}</span>
      </button>
      {retour?.ok && (
        <p role="status" className="text-sm">
          Ajouté au panier pour {prenomEleve}.{" "}
          <Link href="/panier" className="underline">
            Voir le panier
          </Link>
        </p>
      )}
      {retour && !retour.ok && (
        <p role="alert" className="text-xs text-red-700">
          {retour.message}
        </p>
      )}
    </div>
  )
}
