"use client";

import { useEffect, useRef, useState } from "react";
import { SignOutButton } from "@clerk/nextjs";

type Proprietes = {
  // Prénom et nom du compte connecté; null si le compte n'a pas pu être lu.
  nomUsager: string | null;
};

export default function MenuCompte({ nomUsager }: Proprietes) {
  const [ouvert, setOuvert] = useState(false);
  const conteneur = useRef<HTMLDivElement>(null);

  // Ferme le menu sur clic à l'extérieur ou touche Échap.
  useEffect(() => {
    if (!ouvert) return;

    function surClic(evenement: MouseEvent) {
      if (!conteneur.current?.contains(evenement.target as Node)) {
        setOuvert(false);
      }
    }
    function surTouche(evenement: KeyboardEvent) {
      if (evenement.key === "Escape") setOuvert(false);
    }

    document.addEventListener("mousedown", surClic);
    document.addEventListener("keydown", surTouche);
    return () => {
      document.removeEventListener("mousedown", surClic);
      document.removeEventListener("keydown", surTouche);
    };
  }, [ouvert]);

  return (
    <div ref={conteneur} className="relative flex">
      <button
        type="button"
        aria-label="Mon compte"
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-controls="menu-compte"
        onClick={() => setOuvert((valeur) => !valeur)}
        className="text-SP3 transition-colors hover:text-SP4"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-8 w-8"
          aria-hidden="true"
        >
          <circle cx="12" cy="7.5" r="4.5" />
          <path d="M3 20.5C3 16.4 7 13.5 12 13.5s9 2.9 9 7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
        </svg>
      </button>

      {ouvert && (
        <div
          id="menu-compte"
          role="menu"
          className="absolute right-0 top-full z-20 mt-3 min-w-48 overflow-hidden rounded-[var(--rayon-bouton)] bg-SP1 py-2 shadow-[var(--ombre-entete)] ring-2 ring-SP3"
        >
          {nomUsager && (
            <p className="mb-1 max-w-64 truncate border-b-2 border-SP3/20 px-5 pb-2 font-extrabold text-SP3">
              {nomUsager}
            </p>
          )}
          <SignOutButton redirectUrl="/">
            <button
              type="button"
              role="menuitem"
              className="w-full px-5 py-2 text-left font-extrabold italic text-SP3 transition-colors hover:bg-SP2 hover:text-blanc"
            >
              Déconnexion
            </button>
          </SignOutButton>
        </div>
      )}
    </div>
  );
}
