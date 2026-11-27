"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { passerALaCaisse } from "./actions"

// Réserve les places (RM-01, RM-02) puis mène à la confirmation. Aucun montant
// n'est envoyé : le serveur recalcule tout (RM-09).
export default function BoutonCaisse() {
  const router = useRouter()
  const [message, setMessage] = useState<string | null>(null)
  const [enCours, demarrer] = useTransition()

  return (
    <div>
      <button
        type="button"
        disabled={enCours}
        onClick={() => {
          setMessage(null)
          demarrer(async () => {
            const r = await passerALaCaisse()
            if (r.ok) router.push(`/panier/confirmation?commande=${r.commandeId}`)
            else setMessage(r.message)
          })
        }}
        className="rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4 disabled:opacity-60"
      >
        {enCours ? "Réservation en cours…" : "Passer à la caisse"}
      </button>
      {message && (
        <p role="alert" className="mt-2 font-bold text-red-700">
          {message}
        </p>
      )}
    </div>
  )
}
