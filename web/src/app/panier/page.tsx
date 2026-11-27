import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formaterPrix } from "@/lib/catalogue";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { lirePanier } from "@/lib/panier.serveur";
import { retirerDuPanier, viderPanier } from "./actions";
import BoutonActionPanier from "./BoutonActionPanier";
import BoutonCaisse from "./BoutonCaisse";

export const metadata: Metadata = { title: "Panier" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  // RM-09 : articles et montants viennent du serveur (prix lus en base).
  const panier = await lirePanier(compte.compteId);
  const articles = panier?.articles ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-marque">Panier</h1>
      {!panier || articles.length === 0 ? (
        <>
          <p className="mt-4">Votre panier est vide.</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/cours"
              className="rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4"
            >
              Voir les cours
            </Link>
          </div>
        </>
      ) : (
        <div className="mt-4 flex flex-col gap-6">
          <section aria-labelledby="titre-articles">
            <h2 id="titre-articles" className="texte-titre-2 text-SP1">
              Inscriptions choisies
            </h2>
            <ul className="mt-4 flex flex-col gap-4">
              {articles.map((a) => {
                const description = `${a.eleve.prenom} ${a.eleve.nom} — ${a.nomCours}`;
                return (
                  <li
                    key={a.inscriptionId}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--rayon-carte)] border-2 border-SP5 bg-white px-6 py-6"
                  >
                    <p>
                      {description} — {formaterPrix(a.prixCents)}
                    </p>
                    <BoutonActionPanier
                      action={retirerDuPanier.bind(null, a.inscriptionId)}
                      libelle="Retirer"
                      precision={description}
                    />
                  </li>
                );
              })}
            </ul>
            <div className="mt-4">
              <BoutonActionPanier
                action={viderPanier}
                libelle="Vider le panier"
                confirmation="Retirer toutes les inscriptions du panier?"
                variante="contour"
              />
            </div>
          </section>

          <section
            aria-labelledby="titre-recapitulatif"
            className="max-w-md rounded-[var(--rayon-carte)] border-2 border-SP5 bg-white px-6 py-6"
          >
            <h2 id="titre-recapitulatif" className="texte-titre-2 text-SP1">
              Récapitulatif
            </h2>
            <dl className="mt-4 flex flex-col gap-1">
              <Ligne libelle="Sous-total" cents={panier.facture.sousTotalCents} />
              {panier.facture.rabaisCents > 0 && (
                <Ligne
                  libelle="Rabais fratrie (2 enfants ou plus)"
                  cents={-panier.facture.rabaisCents}
                />
              )}
              <Ligne libelle="TPS (5 %)" cents={panier.facture.tpsCents} />
              <Ligne libelle="TVQ (9,975 %)" cents={panier.facture.tvqCents} />
              <Ligne libelle="Total" cents={panier.facture.totalCents} gras />
            </dl>
            <div className="mt-6">
              <BoutonCaisse />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function Ligne({
  libelle,
  cents,
  gras = false,
}: {
  libelle: string;
  cents: number;
  gras?: boolean;
}) {
  return (
    <div className={`flex justify-between gap-4 ${gras ? "mt-2 font-bold" : ""}`}>
      <dt>{libelle}</dt>
      <dd>{formaterPrix(cents)}</dd>
    </div>
  );
}
