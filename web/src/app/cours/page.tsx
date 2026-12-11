import type { Metadata } from "next"
import { prisma } from "@/lib/db"
import { formaterHeureCourte, formaterJour, formaterPrixCourt, imageCours } from "@/lib/catalogue"
import { obtenirCompteCourant } from "@/lib/compte.serveur"
import { listerElevesDuCompte } from "@/lib/eleves.serveur"
import { listerArticlesPanierCompte } from "@/lib/panier.serveur"
import { placesRestantesPourCours } from "@/lib/places.serveur"
import { aUnDesRoles, ROLES_CLIENT } from "@/lib/roles"
import CatalogueCours, {
  type ArticlePanierCatalogue,
  type CoursCatalogue,
  type EleveCatalogue,
  type EtatCompte,
} from "./CatalogueCours"
import { choisirEleve } from "./selection-eleve"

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
    select: {
      coursId: true,
      nom: true,
      image: true,
      jourSemaine: true,
      heureDebut: true,
      prixSessionCents: true,
    },
  })
}

// Seuls l'identifiant et le nom de l'élève sont envoyés au navigateur (Loi 25).
// dansPanier : paires (élève, cours) du panier, identifiants seulement (#153).
async function chargerEleves(): Promise<{
  etat: EtatCompte
  eleves: EleveCatalogue[]
  dansPanier: ArticlePanierCatalogue[]
}> {
  const compte = await obtenirCompteCourant()
  if (!compte) return { etat: "anonyme", eleves: [], dansPanier: [] }
  if (!aUnDesRoles(compte.roles, ROLES_CLIENT)) return { etat: "sansEleve", eleves: [], dansPanier: [] }
  const [lus, dansPanier] = await Promise.all([
    listerElevesDuCompte(compte.compteId),
    listerArticlesPanierCompte(compte.compteId),
  ])
  const eleves = lus.map((e) => ({
    eleveId: e.eleveId,
    // US-17 : le titulaire (en premier dans la liste) s'inscrit lui-même.
    nomComplet: e.estTitulaire ? `Moi (${e.prenom} ${e.nom})` : `${e.prenom} ${e.nom}`,
  }))
  return { etat: eleves.length > 0 ? "pret" : "sansEleve", eleves, dansPanier }
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ eleve?: string | string[] }>
}) {
  const { eleve: eleveDemande } = await searchParams
  let cours: CoursCatalogue[]
  let etat: EtatCompte
  let eleves: EleveCatalogue[]
  let dansPanier: ArticlePanierCatalogue[]
  try {
    const [lus, compte] = await Promise.all([chargerCours(), chargerEleves()])
    const places = await placesRestantesPourCours(lus.map((c) => c.coursId))
    cours = lus.map((c) => {
      // Même règle que l'ajout au panier (ajouterInscriptionAuPanier) : les
      // articles déjà dans le panier du compte comptent pour ce cours (#153).
      const dansMonPanier = compte.dansPanier.filter((a) => a.coursId === c.coursId).length
      return {
        coursId: c.coursId,
        nom: c.nom,
        image: imageCours(c.image),
        ligneHoraire: `${formaterJour(c.jourSemaine)} ${formaterHeureCourte(c.heureDebut)} • ${formaterPrixCourt(c.prixSessionCents)}`,
        complet: (places.get(c.coursId) ?? 0) - dansMonPanier <= 0,
      }
    })
    etat = compte.etat
    eleves = compte.eleves
    dansPanier = compte.dansPanier
  } catch (erreur) {
    console.error("Catalogue : lecture de la base de données impossible", erreur)
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="texte-titre-1 text-SP1">Nos cours</h1>
        <p role="alert" className="mt-8 text-[1.5em] text-red-700">
          Impossible de charger les cours pour le moment. Réessayez plus tard.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texte-titre-1 mb-8 text-SP1">Nos cours</h1>
      <CatalogueCours
        cours={cours}
        eleves={eleves}
        etat={etat}
        dansPanier={dansPanier}
        eleveInitialId={choisirEleve(eleves, eleveDemande)?.eleveId ?? null}
      />
    </div>
  )
}
