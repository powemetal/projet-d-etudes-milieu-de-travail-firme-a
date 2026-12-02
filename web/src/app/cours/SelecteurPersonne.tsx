"use client"

import { useEffect, useId, useRef, useState } from "react"
import type { EleveCatalogue } from "./CatalogueCours"

type Props = {
  idLibelle: string // id du libellé « Personne à inscrire: »
  eleves: EleveCatalogue[]
  valeur: number | null
  onChange: (eleveId: number) => void
  desactive: boolean
  texteDesactive: string
}

// Liste déroulante sur mesure (motif ARIA « listbox à bouton ») : un <select> natif
// ne permet pas de styler ses options. Style repris de la liste d'élèves de
// l'admin (ListeCoursGestion) : lignes alternées SP3 / SP4, sélection SP5.
export default function SelecteurPersonne({
  idLibelle,
  eleves,
  valeur,
  onChange,
  desactive,
  texteDesactive,
}: Props) {
  const id = useId()
  const [ouvert, setOuvert] = useState(false)
  const [actifIndex, setActifIndex] = useState(0)
  const conteneur = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const liste = useRef<HTMLUListElement>(null)

  const choisi = eleves.find((e) => e.eleveId === valeur)
  const idOption = (i: number) => `${id}-option-${i}`

  // Ferme la liste sur clic à l'extérieur.
  useEffect(() => {
    if (!ouvert) return
    function surClic(e: MouseEvent) {
      if (!conteneur.current?.contains(e.target as Node)) setOuvert(false)
    }
    document.addEventListener("mousedown", surClic)
    return () => document.removeEventListener("mousedown", surClic)
  }, [ouvert])

  // À l'ouverture : focus sur la liste et option active visible.
  useEffect(() => {
    if (!ouvert) return
    liste.current?.focus()
    document.getElementById(idOption(actifIndex))?.scrollIntoView({ block: "nearest" })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert, actifIndex])

  function ouvrir() {
    const index = eleves.findIndex((e) => e.eleveId === valeur)
    setActifIndex(index >= 0 ? index : 0)
    setOuvert(true)
  }

  function fermer() {
    setOuvert(false)
    bouton.current?.focus()
  }

  function choisir(i: number) {
    onChange(eleves[i].eleveId)
    fermer()
  }

  function surToucheListe(e: React.KeyboardEvent) {
    const dernier = eleves.length - 1
    const actions: Record<string, () => void> = {
      ArrowDown: () => setActifIndex((i) => Math.min(i + 1, dernier)),
      ArrowUp: () => setActifIndex((i) => Math.max(i - 1, 0)),
      Home: () => setActifIndex(0),
      End: () => setActifIndex(dernier),
      Enter: () => choisir(actifIndex),
      " ": () => choisir(actifIndex),
      Escape: fermer,
      Tab: () => setOuvert(false),
    }
    const action = actions[e.key]
    if (!action) return
    if (e.key !== "Tab") e.preventDefault()
    action()
  }

  return (
    <div ref={conteneur} className="relative mt-1">
      <button
        ref={bouton}
        type="button"
        disabled={desactive}
        onClick={() => (ouvert ? setOuvert(false) : ouvrir())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) && !ouvert) {
            e.preventDefault()
            ouvrir()
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-controls={`${id}-liste`}
        aria-labelledby={`${idLibelle} ${id}-valeur`}
        className="w-full rounded-md bg-SP3 px-10 py-2 text-center text-[length:calc(var(--text-lg)*1.5)] italic text-SP2 disabled:cursor-not-allowed disabled:opacity-70"
      >
        <span id={`${id}-valeur`}>{desactive ? texteDesactive : (choisi?.nomComplet ?? "Choisir…")}</span>
        <svg
          viewBox="0 0 20 12"
          fill="currentColor"
          aria-hidden="true"
          className={`pointer-events-none absolute right-4 top-1/2 h-3 w-5 -translate-y-1/2 text-SP1 transition-transform ${ouvert ? "rotate-180" : ""}`}
        >
          <path d="M0 0h20L10 12Z" />
        </svg>
      </button>

      {ouvert && (
        <ul
          ref={liste}
          id={`${id}-liste`}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={idLibelle}
          aria-activedescendant={idOption(actifIndex)}
          onKeyDown={surToucheListe}
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-[var(--rayon-bouton)] bg-SP3 shadow-[var(--ombre-entete)] outline-none"
        >
          {eleves.map((e, i) => {
            const selectionne = e.eleveId === valeur
            const actif = i === actifIndex
            return (
              <li
                key={e.eleveId}
                id={idOption(i)}
                role="option"
                aria-selected={selectionne}
                title={e.nomComplet}
                onClick={() => choisir(i)}
                onMouseMove={() => setActifIndex(i)}
                className={`cursor-pointer truncate px-4 py-2 text-left text-[length:calc(var(--text-lg)*1.5)] italic transition-colors ${
                  selectionne
                    ? "bg-SP5 text-SP3"
                    : i % 2 === 0
                      ? "bg-SP3 text-SP1"
                      : "bg-SP4 text-SP1"
                } ${actif ? "ring-2 ring-inset ring-SP1" : ""}`}
              >
                {e.nomComplet}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
