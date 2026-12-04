import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue";
import { lireCommandeEnAttente } from "@/lib/commande.serveur";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { TAUX_RABAIS_FRATRIE } from "@/lib/facture";
import { formaterHeureLocale } from "@/lib/heure";
import { lirePanier } from "@/lib/panier.serveur";
import { repartirVersements, versementsAdmissibles } from "@/lib/versements";
import PanneauPanier, { type ArticleAffiche } from "./PanneauPanier";
import ReprisePaiement from "./ReprisePaiement";

export const metadata: Metadata = { title: "Panier" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: PageProps<"/panier">) {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  // RM-09 : articles et montants viennent du serveur (prix lus en base).
  // lirePanier annule d'abord les réservations expirées (RM-02).
  const panier = await lirePanier(compte.compteId);
  const articles = panier?.articles ?? [];

  // Retour depuis Stripe sans paiement (cancel_url) ou commande encore réservée.
  const enAttente = await lireCommandeEnAttente(compte.compteId);
  const reprise = enAttente && (
    <ReprisePaiement
      numero={enAttente.numero}
      totalCents={enAttente.totalCents}
      heureExpiration={formaterHeureLocale(enAttente.expireLe)}
      paiementAnnule={(await searchParams).paiement === "annule"}
    />
  );

  if (!panier || articles.length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        {reprise}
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
      {reprise}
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
        // RM-04 : le choix des versements n'est offert qu'au-dessus du seuil.
        versementsCents={
          versementsAdmissibles(facture.sousTotalCents, facture.rabaisCents)
            ? repartirVersements(facture.totalCents)
            : null
        }
      />
    </div>
  );
}
