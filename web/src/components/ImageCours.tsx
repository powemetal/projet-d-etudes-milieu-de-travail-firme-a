"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { IMAGE_COURS_DEFAUT } from "@/lib/catalogue"
import {
  DELAI_IMAGE_COURS_MS,
  etatImageDejaTerminee,
  transitionImage,
  type EtatImage,
  type EvenementImage,
} from "@/lib/image-cours"

type Props = {
  src: string
  alt: string
  className?: string
  delaiMs?: number
  // Appelé une fois si l'image par défaut remplace l'image du cours.
  onDefaut?: () => void
}

// Image de cours (#115) : espace réservé animé pendant le chargement, puis
// l'image du cours, ou l'image par défaut en cas d'erreur ou après delaiMs.
// La clé sur src repart de zéro quand l'adresse change (aperçu du formulaire admin).
export default function ImageCours(props: Props) {
  return <ImageCoursInterne key={props.src} {...props} />
}

function ImageCoursInterne({
  src,
  alt,
  className = "",
  delaiMs = DELAI_IMAGE_COURS_MS,
  onDefaut,
}: Props) {
  const [etat, setEtat] = useState<EtatImage>("chargement")
  const etatCourant = useRef<EtatImage>("chargement")
  const rappelDefaut = useRef(onDefaut)

  useEffect(() => {
    rappelDefaut.current = onDefaut
  }, [onDefaut])

  const signaler = useCallback((evenement: EvenementImage) => {
    const suivant = transitionImage(etatCourant.current, evenement)
    if (suivant === etatCourant.current) return
    etatCourant.current = suivant
    setEtat(suivant)
    if (suivant === "defaut") rappelDefaut.current?.()
  }, [])

  // Délai maximal : sans réponse après delaiMs, on affiche l'image par défaut.
  useEffect(() => {
    const minuterie = setTimeout(() => signaler("delai"), delaiMs)
    return () => clearTimeout(minuterie)
  }, [delaiMs, signaler])

  // Image déjà terminée avant l'hydratation (cache) : onLoad / onError ne
  // seront pas rappelés, on lit donc l'état de l'élément au montage.
  const verifierDejaTerminee = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return
      const deja = etatImageDejaTerminee(img)
      if (deja) signaler(deja === "chargee" ? "charge" : "erreur")
    },
    [signaler],
  )

  return (
    <div className={`relative aspect-[3/2] overflow-hidden ${className}`}>
      {etat === "chargement" && (
        <div aria-hidden="true" className="absolute inset-0 bg-SP4 motion-safe:animate-pulse" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={verifierDejaTerminee}
        src={etat === "defaut" ? IMAGE_COURS_DEFAUT : src}
        alt={alt}
        onLoad={() => signaler("charge")}
        onError={() => signaler("erreur")}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          etat === "chargement" ? "opacity-0" : "opacity-100"
        }`}
      />
    </div>
  )
}
