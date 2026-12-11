import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Show } from "@clerk/nextjs";

import MenuCompte from "@/components/MenuCompte";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { compterArticlesPanier } from "@/lib/panier.serveur";
import { aUnDesRoles } from "@/lib/roles";

const classeLien =
  "texte-titre-2 uppercase text-SP3 transition-colors hover:text-SP4";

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

// Compteur du panier (#64) : même règle, une erreur ne doit pas bloquer le site.
async function compterPanierSansEchec(compteId: number) {
  try {
    return await compterArticlesPanier(compteId);
  } catch (erreur) {
    unstable_rethrow(erreur);
    console.error("Entete : impossible de compter le panier", erreur);
    return 0;
  }
}

export default async function Entete() {
  const compte = await lireCompteSansEchec();
  const articlesPanier = compte ? await compterPanierSansEchec(compte.compteId) : 0;
  const estAdmin = compte ? aUnDesRoles(compte.roles, ["ADMIN"]) : false;
  const estProf = compte ? aUnDesRoles(compte.roles, ["PROFESSEUR"]) : false;
  const lienEspacePro = estAdmin ? "/admin/cours" : estProf ? "/prof" : null;

  return (
    <header className="bg-SP1">
      <nav
        aria-label="Navigation principale"
        className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 sm:gap-x-8 sm:px-8"
      >
        <div>
          {lienEspacePro && (
            <Link
              href={lienEspacePro}
              className={`${classeLien} inline-flex items-center gap-2`}
            >
              Espace prof / admin
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M15.5 2a6.5 6.5 0 0 0-6.17 8.55L2.3 17.6a1 1 0 0 0-.3.7V21a1 1 0 0 0 1 1h2.5a1 1 0 0 0 1-1v-1h1a1 1 0 0 0 1-1v-1h1a1 1 0 0 0 .7-.3l1.5-1.5A6.5 6.5 0 1 0 15.5 2Zm1.5 6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
              </svg>
            </Link>
          )}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-8">
          <Link href="/cours" className={classeLien}>
            Nos cours
          </Link>
          <Show when="signed-out">
            <Link href="/connexion" className={classeLien}>
              Connexion
            </Link>
          </Show>
          <Show when="signed-in">
            <Link href="/espace-client" className={classeLien}>
              Mon espace client
            </Link>
          </Show>
          <Link
            href="/panier"
            aria-label={
              articlesPanier > 0
                ? `Panier, ${articlesPanier} ${articlesPanier > 1 ? "articles" : "article"}`
                : "Panier"
            }
            className="text-SP3 transition-colors hover:text-SP4"
          >
            <span className="relative flex">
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
              {articlesPanier > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-2 -top-2 min-w-5 rounded-full bg-SP5 px-1 text-center text-xs font-extrabold text-SP3"
                >
                  {articlesPanier}
                </span>
              )}
            </span>
          </Link>
          <Show when="signed-in">
            <MenuCompte
              nomUsager={compte ? `${compte.prenom} ${compte.nom}` : null}
            />
          </Show>
        </div>
      </nav>
    </header>
  );
}
