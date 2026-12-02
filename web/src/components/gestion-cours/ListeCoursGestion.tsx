"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { supprimerCours } from "@/app/admin/cours/actions"
import { IconeGroupe } from "@/components/Icones"
import {
  classeBoutonAnnuler,
  classeBoutonClair,
  classeCarte,
} from "@/components/styles-cartes"
import type { CoursGestion, EleveCoursGestion } from "@/lib/gestion-cours.serveur"

const NON_RENSEIGNE = "Non renseigné"

type Props = {
  cours: CoursGestion[]
  // true : admin (Supprimer, Modifier, Ajouter un cours). false : prof, lecture seule.
  gestion: boolean
  messageAucunCours: string
}

// Liste de cours repliables (maquettes GestionCoursAdmin.png et GestionCoursProf.png) :
// tous fermés à l'ouverture de la page, un seul ouvert à la fois.
export default function ListeCoursGestion({ cours, gestion, messageAucunCours }: Props) {
  const [ouvertId, setOuvertId] = useState<number | null>(null)
  const [erreurs, setErreurs] = useState<Record<number, string>>({})
  const [enCours, demarrer] = useTransition()

  function basculer(coursId: number) {
    setOuvertId((actuel) => (actuel === coursId ? null : coursId))
  }

  function supprimer(c: CoursGestion) {
    if (!window.confirm(`Supprimer le cours « ${c.titre} »? Cette action est irréversible.`)) return
    setErreurs((e) => ({ ...e, [c.coursId]: "" }))
    demarrer(async () => {
      const r = await supprimerCours(c.coursId)
      if (r.message) {
        setErreurs((e) => ({ ...e, [c.coursId]: r.message ?? "" }))
      } else {
        setOuvertId(null)
      }
    })
  }

  return (
    <div className="flex flex-col gap-10">
      {cours.length === 0 ? (
        <p className="text-center texte-corps-italique text-SP1">{messageAucunCours}</p>
      ) : (
        <ul className="flex flex-col gap-10">
          {cours.map((c) => {
            const ouvert = ouvertId === c.coursId
            const erreur = erreurs[c.coursId]
            const idDetail = `detail-cours-${c.coursId}`
            return (
              <li key={c.coursId} className="flex flex-col gap-4">
                <article className={classeCarte}>
                  <h2>
                    <button
                      type="button"
                      onClick={() => basculer(c.coursId)}
                      aria-expanded={ouvert}
                      aria-controls={idDetail}
                      className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2 text-left"
                    >
                      <span>
                        <span className="texte-titre-2 block">{c.titre}</span>
                        <span className="block texte-corps-italique">{c.professeur}</span>
                        <span className="block texte-corps-italique">{c.periode}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="texte-titre-2" aria-hidden="true">
                          {c.inscrits}/{c.capacite}
                        </span>
                        <span className="sr-only">
                          {c.inscrits} inscrits sur {c.capacite} places
                        </span>
                        <IconeGroupe className="h-12 w-12 text-SP3" />
                      </span>
                    </button>
                  </h2>

                  {ouvert && (
                    <div id={idDetail} className="mt-2">
                      <DetailEleves eleves={c.eleves} />
                      {gestion && (
                        <div className="mt-6 flex flex-wrap justify-end gap-4 sm:gap-8">
                          <button
                            type="button"
                            onClick={() => supprimer(c)}
                            disabled={enCours}
                            className={`${classeBoutonAnnuler} min-w-40 disabled:cursor-wait disabled:opacity-60`}
                          >
                            Supprimer<span className="sr-only"> le cours {c.titre}</span>
                          </button>
                          <Link
                            href={`/admin/cours/${c.coursId}`}
                            className={`${classeBoutonClair} min-w-40 text-center`}
                          >
                            Modifier<span className="sr-only"> le cours {c.titre}</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </article>

                {/* Message d'erreur sous la carte ouverte qui l'a causé; absent sinon. */}
                {ouvert && erreur && (
                  <p
                    role="alert"
                    className="rounded-[var(--rayon-bouton)] bg-SP3 px-6 py-5 text-center text-[1.5em] font-bold text-red-800"
                  >
                    {erreur}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {gestion && (
        <Link
          href="/admin/cours/nouveau"
          className="texte-titre-1 w-full rounded-[var(--rayon-carte)] bg-SP3 px-6 py-6 text-center text-SP1 transition-colors hover:text-SP2"
        >
          Ajouter un cours
        </Link>
      )}
    </div>
  )
}

// Liste des élèves inscrits (à gauche) et fiche de l'élève sélectionné (à droite).
function DetailEleves({ eleves }: { eleves: EleveCoursGestion[] }) {
  const [selectionId, setSelectionId] = useState<number | null>(eleves[0]?.inscriptionId ?? null)
  const choisi = eleves.find((e) => e.inscriptionId === selectionId) ?? eleves[0]

  if (!choisi) {
    return (
      <p className="rounded-[var(--rayon-bouton)] bg-white/20 px-5 py-4 texte-corps-italique">
        Aucun élève inscrit à ce cours.
      </p>
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,22rem)_1fr]">
      <ul
        aria-label="Élèves inscrits"
        // self-start : la liste garde la hauteur de son contenu (sinon la grille
        // l'étire et l'arrondi du bas tombe sous le dernier élève).
        className="max-h-80 self-start overflow-y-auto rounded-[var(--rayon-bouton)]"
      >
        {eleves.map((e, i) => {
          const actif = e.inscriptionId === choisi.inscriptionId
          return (
            <li key={e.inscriptionId}>
              <button
                type="button"
                onClick={() => setSelectionId(e.inscriptionId)}
                aria-pressed={actif}
                title={e.enfant}
                className={`block w-full truncate px-4 py-2 text-left texte-corps-italique transition-colors ${
                  actif
                    ? "bg-SP5 text-SP3"
                    : i % 2 === 0
                      ? "bg-SP4 text-SP1 hover:bg-SP3"
                      : "bg-SP4/75 text-SP1 hover:bg-SP3"
                }`}
              >
                {e.enfant}
              </button>
            </li>
          )
        })}
      </ul>

      <div
        aria-live="polite"
        className="grid gap-x-8 gap-y-5 rounded-[var(--rayon-bouton)] bg-white/25 px-5 py-4 texte-corps-italique sm:grid-cols-2"
      >
        <div className="flex flex-col gap-2">
          <div>
            <p>Enfant</p>
            <p className="texte-titre-2">{choisi.enfant}</p>
          </div>
          <div>
            <p>Compte parent</p>
            <p className="texte-titre-2">{choisi.parent}</p>
          </div>
        </div>
        {/* Contact d'urgence et santé : pas encore dans le schéma (#108), valeurs par défaut. */}
        <div>
          <p className="font-extrabold">Contact en cas d&apos;urgence</p>
          <p>{NON_RENSEIGNE}</p>
        </div>
        <div className="sm:col-span-2">
          <p className="font-extrabold">Informations de santé connues</p>
          <p>Aucune information au dossier.</p>
        </div>
      </div>
    </div>
  )
}
