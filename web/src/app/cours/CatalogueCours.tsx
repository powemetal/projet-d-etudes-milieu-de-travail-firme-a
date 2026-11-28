"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { ajouterAuPanier } from "@/app/panier/actions"
import { IMAGE_COURS_DEFAUT } from "@/lib/catalogue"

export type CoursCatalogue = {
  coursId: number
  nom: string
  image: string
  ligneHoraire: string
  complet: boolean
}

export type EleveCatalogue = { eleveId: number; nomComplet: string }

// anonyme : non connecté; sansEleve : connecté sans élève (ou sans rôle PARENT).
export type EtatCompte = "anonyme" | "sansEleve" | "pret"

type Message = { type: "erreur" | "succes"; texte: string } | null

const MESSAGES_ETAT: Record<Exclude<EtatCompte, "pret">, string> = {
  anonyme: "Connectez-vous pour inscrire un élève",
  sansEleve: "Ajoutez un élève dans votre espace client",
}

export default function CatalogueCours({
  cours,
  eleves,
  etat,
  eleveInitialId,
}: {
  cours: CoursCatalogue[]
  eleves: EleveCatalogue[]
  etat: EtatCompte
  // Enfant présélectionné (?eleve=), déjà validé côté serveur contre le compte.
  eleveInitialId: number | null
}) {
  const [eleveId, setEleveId] = useState<number | null>(eleveInitialId)
  const [message, setMessage] = useState<Message>(null)
  const [enCours, demarrer] = useTransition()
  const pret = etat === "pret" && eleveId !== null

  function ajouter(c: CoursCatalogue) {
    const id = eleveId
    if (!pret || id === null || c.complet) return
    setMessage(null)
    demarrer(async () => {
      const r = await ajouterAuPanier(id, c.coursId)
      const nom = eleves.find((e) => e.eleveId === id)?.nomComplet ?? ""
      setMessage(
        r.ok
          ? { type: "succes", texte: `${c.nom} ajouté au panier pour ${nom}.` }
          : { type: "erreur", texte: r.message },
      )
    })
  }

  return (
    <>
      <div>
        <label htmlFor="personne" className="text-lg font-extrabold italic text-SP2">
          Personne à inscrire:
        </label>
        <div className="relative mt-1">
          <select
            id="personne"
            value={eleveId ?? ""}
            onChange={(e) => setEleveId(Number(e.target.value))}
            disabled={etat !== "pret"}
            className="w-full appearance-none rounded-md bg-SP3 px-10 py-2 text-center text-lg italic text-SP2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {etat === "pret" ? (
              eleves.map((e) => (
                <option key={e.eleveId} value={e.eleveId}>
                  {e.nomComplet}
                </option>
              ))
            ) : (
              <option value="">{MESSAGES_ETAT[etat]}</option>
            )}
          </select>
          <svg
            viewBox="0 0 20 12"
            fill="currentColor"
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 h-3 w-5 -translate-y-1/2 text-SP1"
          >
            <path d="M0 0h20L10 12Z" />
          </svg>
        </div>
        {/* Espace réservé aux messages, sous le sélecteur : invisible tant qu'il
            est vide, mais sa hauteur est conservée pour que les cartes ne bougent pas. */}
        <div aria-live="polite" className="mt-2 flex min-h-12 items-center justify-center text-center">
          {message && (
            <p
              role={message.type === "erreur" ? "alert" : "status"}
              className={message.type === "erreur" ? "font-medium text-red-700" : "font-medium text-SP2"}
            >
              {message.texte}
            </p>
          )}
        </div>
      </div>

      {cours.length === 0 ? (
        <p className="mt-6">Aucun cours disponible pour le moment.</p>
      ) : (
        <ul className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-16">
          {cours.map((c) => {
            const desactive = !pret || c.complet || enCours
            return (
              <li
                key={c.coursId}
                className="flex flex-col overflow-hidden rounded-[var(--rayon-carte)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.image}
                  alt=""
                  // Image introuvable (lien brisé) : on bascule sur l'image par défaut, une seule fois.
                  onError={(e) => {
                    const img = e.currentTarget
                    if (!img.src.endsWith(IMAGE_COURS_DEFAUT)) img.src = IMAGE_COURS_DEFAUT
                  }}
                  className="aspect-[3/2] w-full object-cover"
                />
                <div className="flex flex-1 flex-col items-center bg-gradient-to-b from-SP2 to-SP5 px-4 pb-4 pt-2 text-center">
                  <h2 className="texte-titre-2 text-SP4">{c.nom}</h2>
                  <p className="text-lg italic text-SP3">{c.ligneHoraire}</p>
                  <button
                    type="button"
                    onClick={() => ajouter(c)}
                    disabled={desactive}
                    aria-label={c.complet ? `${c.nom} : complet` : `Ajouter ${c.nom} au panier`}
                    className="mt-4 rounded-[var(--rayon-bouton)] bg-SP3 px-12 py-3 text-xl font-extrabold italic text-SP1 transition-colors hover:text-SP2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-SP1"
                  >
                    {c.complet ? "Complet" : "Ajouter"}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-12 flex flex-col md:flex-row md:justify-end">
        <Link
          href="/panier"
          className="texte-titre-1 inline-flex items-center justify-center gap-3 rounded-[var(--rayon-bouton)] bg-SP5 px-12 py-4 text-SP3 transition-colors hover:text-SP4 md:min-w-[16rem]"
        >
          Panier
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-8 w-8"
            aria-hidden="true"
          >
            <path d="M2 3a1 1 0 0 1 1-1h1.6a1.5 1.5 0 0 1 1.46 1.16L6.3 4H20a1 1 0 0 1 .97 1.24l-1.8 7.2A2 2 0 0 1 17.23 14H8.1l.3 1.5H18a1 1 0 1 1 0 2H7.6a1.5 1.5 0 0 1-1.47-1.2L4.3 4H3a1 1 0 0 1-1-1Z" />
            <circle cx="9" cy="20" r="1.6" />
            <circle cx="17" cy="20" r="1.6" />
          </svg>
        </Link>
      </div>
    </>
  )
}
