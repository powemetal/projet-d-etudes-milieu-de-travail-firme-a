import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";

import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { aUnDesRoles } from "@/lib/roles";

const liens = [
  { href: "/prof", libelle: "Espace prof" },
  { href: "/cours", libelle: "Nos cours" },
  { href: "/espace-client", libelle: "Mon espace client" },
];

// L'en-tête est rendu sur toutes les pages (layout racine) : une erreur ici
// rendrait tout le site inaccessible aux utilisateurs connectés (#103).
// En cas d'échec, on journalise et on affiche l'en-tête sans le lien admin.
async function lireCompteSansEchec() {
  try {
    return await obtenirCompteCourant();
  } catch (erreur) {
    // Laisse passer les erreurs internes de Next.js (rendu dynamique, redirect…).
    unstable_rethrow(erreur);
    console.error("Entete : impossible de charger le compte courant", erreur);
    return null;
  }
}

export default async function Entete() {
  const compte = await lireCompteSansEchec();
  const estAdmin = compte ? aUnDesRoles(compte.roles, ["ADMIN"]) : false;

  return (
    <header className="bg-accent">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-3"
          aria-label="Studio Pirouette, accueil"
        >
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-marque text-xl font-bold text-white sm:h-16 sm:w-16"
          >
            SP
          </span>
          <span className="text-lg font-bold text-marque-fonce sm:text-2xl">
            Studio Pirouette
          </span>
        </Link>

        <nav
          aria-label="Navigation principale"
          className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-medium"
        >
          {liens.map((lien) => (
            <Link key={lien.href} href={lien.href} className="hover:text-marque">
              {lien.libelle}
            </Link>
          ))}
          {estAdmin && (
            <Link href="/admin" className="hover:text-marque">
              Administration
            </Link>
          )}
          <Link
            href="/panier"
            aria-label="Panier"
            className="rounded p-1 text-marque hover:text-marque-fonce"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
              aria-hidden="true"
            >
              <circle cx="9" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
              <path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" />
            </svg>
          </Link>
          <Show when="signed-out">
            <SignInButton>
              <button type="button" className="hover:text-marque">
                Connexion
              </button>
            </SignInButton>
            <SignUpButton>
              <button
                type="button"
                className="rounded bg-marque px-3 py-1 text-white hover:bg-marque-fonce"
              >
                Créer un compte
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <UserButton />
          </Show>
        </nav>
      </div>
    </header>
  );
}
