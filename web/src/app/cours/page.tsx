import type { Metadata } from "next"
import Link from "next/link"
import { prisma } from "@/lib/db"
import {
  admissibleVersements,
  disciplineValide,
  formaterHeure,
  formaterJour,
  formaterPrix,
} from "@/lib/catalogue"
import { placesRestantesPourCours } from "@/lib/places.serveur"
import { obtenirCompteCourant } from "@/lib/compte.serveur"
import { listerElevesDuCompte } from "@/lib/eleves.serveur"
import BoutonAjoutPanier from "./BoutonAjoutPanier"
import { choisirEleve, lienCatalogue } from "./selection-eleve"

export const metadata: Metadata = { title: "Nos cours" }
export const dynamic = "force-dynamic"

async function chargerCours() {
  const dernier = await prisma.cours.findFirst({
    orderBy: { dateDebutSession: "desc" },
    select: { session: true, annee: true },
  })
  if (!dernier) return []
  return prisma.cours.findMany({
    where: { session: dernier.session, annee: dernier.annee },
    orderBy: [{ jourSemaine: "asc" }, { heureDebut: "asc" }],
    include: {
      professeur: {
        include: { compte: { select: { prenom: true, nom: true } } },
      },
    },
  })
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ discipline?: string | string[]; eleve?: string | string[] }>
}) {
  const { discipline: demandee, eleve: eleveDemande } = await searchParams
  let cours: Awaited<ReturnType<typeof chargerCours>>
  let places: Map<number, number>
  let filtre: string | null
  // Enfants du parent connecté (#64); null si personne n'est connecté.
  let eleves: { eleveId: number; prenom: string; nom: string }[] | null = null
  try {
    cours = await chargerCours()
    const compte = await obtenirCompteCourant()
    if (compte) eleves = await listerElevesDuCompte(compte.compteId)
    filtre = disciplineValide(
      demandee,
      cours.map((c) => c.discipline),
    )
    const visibles = filtre ? cours.filter((c) => c.discipline === filtre) : cours
    places = await placesRestantesPourCours(visibles.map((c) => c.coursId))
  } catch (erreur) {
    console.error("Catalogue : lecture de la base de données impossible", erreur)
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <h1 className="text-2xl font-bold text-marque">Nos cours</h1>
        <p role="alert" className="mt-4">
          Impossible de charger les cours pour le moment. Réessayez plus tard.
        </p>
      </div>
    )
  }

  const disciplines = [...new Set(cours.map((c) => c.discipline))].sort()
  const visibles = filtre ? cours.filter((c) => c.discipline === filtre) : cours
  const eleveChoisi = eleves ? choisirEleve(eleves, eleveDemande) : null
  const idChoisi = eleveChoisi?.eleveId ?? null
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-marque">Nos cours</h1>
      <p className="mt-2 text-sm">
        10 % de rabais sur les inscriptions multiples. Paiement en versements
        mensuels offert pour un total de 500 $ et plus.
      </p>

      {eleves && eleves.length === 0 && (
        <p className="mt-6">
          Pour inscrire un enfant, ajoutez d&apos;abord son profil dans{" "}
          <Link href="/espace-client" className="underline">
            votre espace client
          </Link>
          .
        </p>
      )}
      {eleves && eleves.length > 0 && (
        <nav aria-label="Choisir l'enfant à inscrire" className="mt-6">
          <h2 className="texte-titre-2 text-SP1">Inscrire :</h2>
          <ul className="mt-2 flex flex-wrap gap-4">
            {eleves.map((e) => (
              <li key={e.eleveId}>
                <Link
                  href={lienCatalogue(filtre, e.eleveId)}
                  aria-current={e.eleveId === idChoisi ? "true" : undefined}
                  className={
                    e.eleveId === idChoisi
                      ? "inline-block rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4"
                      : "inline-block rounded-[var(--rayon-bouton)] border-2 border-SP5 px-6 py-3 font-extrabold italic text-SP5 transition-colors hover:bg-SP5 hover:text-SP3"
                  }
                >
                  {e.prenom} {e.nom}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {disciplines.length > 0 && (
        <nav aria-label="Filtrer par discipline" className="mt-6 flex flex-wrap gap-2">
          <Link
            href={lienCatalogue(null, idChoisi)}
            aria-current={filtre ? undefined : "page"}
            className={`rounded-full px-4 py-1 text-sm font-medium ${
              filtre ? "bg-accent text-marque-fonce" : "bg-marque text-white"
            }`}
          >
            Toutes
          </Link>
          {disciplines.map((d) => (
            <Link
              key={d}
              href={lienCatalogue(d, idChoisi)}
              aria-current={filtre === d ? "page" : undefined}
              className={`rounded-full px-4 py-1 text-sm font-medium ${
                filtre === d ? "bg-marque text-white" : "bg-accent text-marque-fonce"
              }`}
            >
              {d}
            </Link>
          ))}
        </nav>
      )}

      {visibles.length === 0 ? (
        <p className="mt-8">Aucun cours disponible pour le moment.</p>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibles.map((c) => {
            const restantes = places.get(c.coursId) ?? 0
            return (
              <li
                key={c.coursId}
                className="flex flex-col overflow-hidden rounded-lg border border-accent bg-white shadow-sm"
              >
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image} alt="" className="h-40 w-full object-cover" />
                ) : (
                  <div aria-hidden="true" className="h-40 w-full bg-accent" />
                )}
                <div className="flex flex-1 flex-col gap-1 p-4">
                  <h2 className="text-lg font-bold text-marque-fonce">{c.nom}</h2>
                  <p className="text-sm text-marque">{c.discipline}</p>
                  <p className="text-sm">
                    {formaterJour(c.jourSemaine)}, {formaterHeure(c.heureDebut)} ·{" "}
                    {c.dureeMinutes} min · {c.nombreCours} cours
                  </p>
                  <p className="text-sm">
                    Professeur : {c.professeur.compte.prenom} {c.professeur.compte.nom}
                  </p>
                  <p className="mt-2 text-lg font-bold">
                    {formaterPrix(c.prixSessionCents)}{" "}
                    <span className="text-xs font-normal">avant taxes</span>
                  </p>
                  {admissibleVersements(c.prixSessionCents) && (
                    <p className="text-xs">Admissible aux versements mensuels</p>
                  )}
                  {restantes === 0 ? (
                    <p className="mt-2 font-bold text-red-700">Complet</p>
                  ) : (
                    <p className="mt-2 text-sm">
                      {restantes} {restantes > 1 ? "places restantes" : "place restante"}
                    </p>
                  )}
                  {eleveChoisi && (
                    <BoutonAjoutPanier
                      eleveId={eleveChoisi.eleveId}
                      coursId={c.coursId}
                      prenomEleve={eleveChoisi.prenom}
                      nomCours={c.nom}
                      complet={restantes === 0}
                    />
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
