"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { ajouterAuPanier } from "@/app/panier/actions"
import { IMAGE_COURS_DEFAUT } from "@/lib/catalogue"
import SelecteurPersonne from "./SelecteurPersonne"

export type CoursCatalogue = {
  coursId: number
  nom: string
  image: string
  ligneHoraire: string
  complet: boolean
}

export type EleveCatalogue = { eleveId: number; nomComplet: string }

// Paire (élève, cours) déjà dans le panier (#153).
export type ArticlePanierCatalogue = { eleveId: number; coursId: number }

// anonyme : non connecté; sansEleve : connecté sans élève.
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
  dansPanier,
  eleveInitialId,
}: {
  cours: CoursCatalogue[]
  eleves: EleveCatalogue[]
  etat: EtatCompte
  // Rafraîchi par revalidatePath("/cours") après un ajout ou un retrait.
  dansPanier: ArticlePanierCatalogue[]
  // Enfant présélectionné (?eleve=), déjà validé côté serveur contre le compte.
  eleveInitialId: number | null
}) {
  const [eleveId, setEleveId] = useState<number | null>(eleveInitialId)
  const [message, setMessage] = useState<Message>(null)
  const [enCours, demarrer] = useTransition()
  const pret = etat === "pret" && eleveId !== null

  // Le cours est déjà dans le panier pour la personne sélectionnée.
  function estDejaAjoute(coursId: number): boolean {
    return eleveId !== null && dansPanier.some((a) => a.eleveId === eleveId && a.coursId === coursId)
  }

  function ajouter(c: CoursCatalogue) {
    const id = eleveId
    if (!pret || id === null || c.complet || estDejaAjoute(c.coursId)) return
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
        <p id="libelle-personne" className="text-2xl font-extrabold italic text-SP1">
          Personne à inscrire:
        </p>
        <SelecteurPersonne
          idLibelle="libelle-personne"
          eleves={eleves}
          valeur={eleveId}
          onChange={setEleveId}
          desactive={etat !== "pret"}
          texteDesactive={etat === "pret" ? "" : MESSAGES_ETAT[etat]}
        />
        {/* Espace réservé aux messages, sous le sélecteur : invisible tant qu'il
            est vide, mais sa hauteur est conservée pour que les cartes ne bougent pas. */}
        <div aria-live="polite" className="mt-2 flex min-h-12 items-center justify-center text-center">
          {message && (
            <p
              role={message.type === "erreur" ? "alert" : "status"}
              className={message.type === "erreur" ? "text-[1.5em] font-medium text-red-700" : "text-[1.5em] font-medium text-SP2"}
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
            const dejaAjoute = estDejaAjoute(c.coursId)
            const desactive = !pret || dejaAjoute || c.complet || enCours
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
                    aria-label={
                      dejaAjoute
                        ? `${c.nom} : déjà dans le panier`
                        : c.complet
                          ? `${c.nom} : complet`
                          : `Ajouter ${c.nom} au panier`
                    }
                    className="mt-4 rounded-[var(--rayon-bouton)] bg-SP3 px-12 py-3 text-xl font-extrabold italic text-SP1 transition-colors hover:text-SP2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-SP1"
                  >
                    {dejaAjoute ? "Déjà ajouté" : c.complet ? "Complet" : "Ajouter"}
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
