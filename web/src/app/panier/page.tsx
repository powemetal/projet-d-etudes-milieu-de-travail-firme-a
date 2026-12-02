import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { TAUX_RABAIS_FRATRIE } from "@/lib/facture";
import { lirePanier } from "@/lib/panier.serveur";
import PanneauPanier, { type ArticleAffiche } from "./PanneauPanier";

export const metadata: Metadata = { title: "Panier" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  // RM-09 : articles et montants viennent du serveur (prix lus en base).
  const panier = await lirePanier(compte.compteId);
  const articles = panier?.articles ?? [];

  if (!panier || articles.length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="texte-titre-1 text-SP2">Panier</h1>
        <p className="mt-4 texte-corps-italique">Votre panier est vide.</p>
        <Link
          href="/cours"
          className="texte-titre-2 mt-8 inline-block rounded-[var(--rayon-bouton)] bg-SP5 px-12 py-4 text-SP3 transition-colors hover:text-SP4"
        >
          Voir les cours
        </Link>
      </div>
    );
  }

  const articlesAffiches: ArticleAffiche[] = articles.map((a) => ({
    inscriptionId: a.inscriptionId,
    participant: `${a.eleve.prenom} ${a.eleve.nom}`,
    nomCours: a.nomCours,
    horaire: `${formaterJour(a.jourSemaine)} ${formaterHeureCourte(a.heureDebut)}`,
    prixCents: a.prixCents,
  }));
  const { facture } = panier;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
      <h1 className="sr-only">Panier</h1>
      <PanneauPanier
        compte={{ nom: `${compte.prenom} ${compte.nom}`, email: compte.email }}
        articles={articlesAffiches}
        rabaisPourcentage={
          facture.rabaisCents > 0 ? Math.round(TAUX_RABAIS_FRATRIE * 100) : null
        }
        montants={{
          rabaisCents: facture.rabaisCents,
          // Sous-total affiché après rabais (maquette) : les taxes s'appliquent sur ce montant (RM-11).
          sousTotalApresRabaisCents: facture.sousTotalCents - facture.rabaisCents,
          tpsCents: facture.tpsCents,
          tvqCents: facture.tvqCents,
          totalCents: facture.totalCents,
        }}
      />
    </div>
  );
}
