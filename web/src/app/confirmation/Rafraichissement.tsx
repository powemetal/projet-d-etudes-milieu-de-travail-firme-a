"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

const INTERVALLE_MS = 2000
const ESSAIS_MAX = 30 // environ une minute

// Relit la page tant que le webhook Stripe n'a pas confirmé la commande.
export default function Rafraichissement() {
  const router = useRouter()
  const [essais, setEssais] = useState(0)

  useEffect(() => {
    if (essais >= ESSAIS_MAX) return
    const minuterie = setTimeout(() => {
      router.refresh()
      setEssais((n) => n + 1)
    }, INTERVALLE_MS)
    return () => clearTimeout(minuterie)
  }, [essais, router])

  if (essais < ESSAIS_MAX) return null
  return (
    <p className="mt-4 texte-corps-taille">
      La confirmation prend plus de temps que prévu. Votre paiement est bien reçu par
      Stripe : rechargez cette page dans quelques minutes ou consultez votre espace client.
    </p>
  )
}
