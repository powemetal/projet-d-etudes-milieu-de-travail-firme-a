import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texte-titre-1 text-SP1">Mon espace client</h1>
      <p className="mt-2">Cette page sera bientôt disponible.</p>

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
