import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import { obtenirCompteCourant } from "@/lib/compte.serveur";

export const metadata: Metadata = { title: "Mon espace client" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  const coordonnees = [
    { libelle: "Prénom", valeur: compte.prenom },
    { libelle: "Nom", valeur: compte.nom },
    { libelle: "Courriel", valeur: compte.email },
    { libelle: "Téléphone", valeur: compte.telephone },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texte-titre-1 text-SP1">Mon espace client</h1>

      <section aria-labelledby="titre-detenteur" className="mt-8">
        <h2 id="titre-detenteur" className="texte-titre-2 text-SP1">
          Détenteur du compte
        </h2>
        <dl className="mt-2">
          {coordonnees.map((c) => (
            <div key={c.libelle}>
              <dt className="inline">{c.libelle} : </dt>
              <dd className="inline">{c.valeur || "Non renseigné"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="titre-enfants" className="mt-8">
        <h2 id="titre-enfants" className="texte-titre-2 text-SP1">
          Mes enfants
        </h2>
        {/* Lot 03 : cartes élèves (#62) */}
        <p className="mt-2">Cette section sera bientôt disponible.</p>
      </section>

      <div className="mt-8 flex flex-wrap gap-4">
        <Link
          href="/compte/profil"
          className="rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4"
        >
          Mon profil
        </Link>
        <SignOutButton redirectUrl="/">
          <button
            type="button"
            className="rounded-[var(--rayon-bouton)] border-2 border-SP5 px-6 py-3 font-extrabold italic text-SP5 transition-colors hover:bg-SP5 hover:text-SP3"
          >
            Déconnexion
          </button>
        </SignOutButton>
      </div>
    </div>
  );
}
