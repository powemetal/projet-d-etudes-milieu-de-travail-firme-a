"use client"

import { useState, useTransition } from "react"
import type { ResultatPanier } from "./actions"

type Props = {
  action: () => Promise<ResultatPanier>
  libelle: string
  // Texte lu par les lecteurs d'écran en plus du libellé (ex. l'article visé).
  precision?: string
  confirmation?: string
  variante?: "lien" | "contour"
}

const classes = {
  lien: "text-red-700 hover:underline disabled:opacity-60",
  contour:
    "rounded-[var(--rayon-bouton)] border-2 border-SP5 px-6 py-3 font-extrabold italic text-SP5 transition-colors hover:bg-SP5 hover:text-SP3 disabled:opacity-60",
}

// Bouton qui appelle une Server Action du panier (retrait, vidage) et affiche
// son message d'échec. La page est rafraîchie par revalidatePath côté serveur.
export default function BoutonActionPanier({
  action,
  libelle,
  precision,
  confirmation,
  variante = "lien",
}: Props) {
  const [message, setMessage] = useState<string | null>(null)
  const [enCours, demarrer] = useTransition()

  return (
    <div>
      <button
        type="button"
        disabled={enCours}
        onClick={() => {
          if (confirmation && !window.confirm(confirmation)) return
          setMessage(null)
          demarrer(async () => {
            const r = await action()
            if (!r.ok) setMessage(r.message)
          })
        }}
        className={classes[variante]}
      >
        {libelle}
        {precision && <span className="sr-only"> {precision}</span>}
      </button>
      {message && (
        <p role="alert" className="mt-1 max-w-xs text-xs text-red-700">
          {message}
        </p>
      )}
    </div>
  )
}
