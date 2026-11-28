import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { formaterPrix } from "@/lib/catalogue";
import { lireCommandeReservee } from "@/lib/commande.serveur";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { formaterHeureLocale } from "./heure";

export const metadata: Metadata = { title: "Réservation confirmée" };
export const dynamic = "force-dynamic";

const schemaParametres = z.object({
  commande: z.coerce.number().int().positive(),
});

// Démo 1 : paiement contourné, Stripe arrive avec US-07 (#66).
// Cette page ne fait que lire la commande réservée : rien n'est écrit en base.
export default async function Page({
  searchParams,
}: PageProps<"/panier/confirmation">) {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  const parametres = schemaParametres.safeParse(await searchParams);
  if (!parametres.success) redirect("/panier");

  // Filtrée par compteId : la commande d'un autre compte est introuvable.
  const commande = await lireCommandeReservee(
    compte.compteId,
    parametres.data.commande,
  );
  if (!commande) redirect("/panier");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="texte-titre-1 text-SP1">Réservation confirmée</h1>

      <section
        aria-labelledby="titre-commande"
        className="mt-8 max-w-md rounded-[var(--rayon-carte)] border-2 border-SP5 bg-white px-6 py-6"
      >
        <h2 id="titre-commande" className="texte-titre-2 text-SP1">
          Commande {commande.numero}
        </h2>
        <p className="mt-2 font-bold">
          Vos places sont réservées jusqu&apos;à{" "}
          {formaterHeureLocale(commande.expireLe)}.
        </p>
        <ul className="mt-4 flex flex-col gap-1">
          {commande.inscriptions.map((i) => (
            <li key={i.inscriptionId}>
              {i.eleve.prenom} {i.eleve.nom} — {i.nomCoursSnapshot}
            </li>
          ))}
        </ul>
        {/* Montant figé à la caisse (RM-08), jamais recalculé ici. */}
        {commande.rabaisCents > 0 && (
          <p className="mt-4">
            Rabais fratrie (2 enfants ou plus) :{" "}
            {formaterPrix(-commande.rabaisCents)}
          </p>
        )}
        <p className="mt-4 font-bold">
          Total : {formaterPrix(commande.totalCents)}
        </p>
        <p className="mt-4 text-sm">
          Le paiement en ligne sera bientôt disponible.
        </p>
      </section>

      <div className="mt-8 flex flex-wrap gap-4">
        <Link
          href="/espace-client"
          className="rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4"
        >
          Voir mon espace client
        </Link>
      </div>
    </div>
  );
}
