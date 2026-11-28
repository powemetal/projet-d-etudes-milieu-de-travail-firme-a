import type { Metadata } from "next";
import Link from "next/link";
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue";
import { listerCoursDuProfesseur, obtenirProfesseurCourant } from "@/lib/prof.serveur";
import IconeEleve from "./IconeEleve";

export const metadata: Metadata = { title: "Mes cours" };
export const dynamic = "force-dynamic";

// Espace prof (US-14, #53) : seulement les cours du professeur connecté.
export default async function Page() {
  const { professeurId } = await obtenirProfesseurCourant();
  const cours = professeurId === null ? [] : await listerCoursDuProfesseur(professeurId);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texte-titre-1 text-SP1">Mes cours</h1>

      {cours.length === 0 ? (
        <p className="mt-4 text-lg italic">
          Aucun cours ne vous est attribué pour le moment.
        </p>
      ) : (
        <ul className="mt-8 flex flex-col gap-8">
          {cours.map((c) => (
            <li key={c.coursId}>
              <Link
                href={`/prof/cours/${c.coursId}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--rayon-carte)] bg-gradient-to-b from-SP2 to-SP5 px-6 py-4 text-SP3 transition-colors hover:text-SP4"
              >
                <span className="texte-titre-2">
                  {c.nom} — {formaterJour(c.jourSemaine)} {formaterHeureCourte(c.heureDebut)} — {c.salle}
                </span>
                <span className="texte-titre-2 flex items-center gap-2">
                  <span aria-hidden="true">{c.nbElevesConfirmes}</span>
                  <IconeEleve />
                  <span className="sr-only">
                    {c.nbElevesConfirmes}{" "}
                    {c.nbElevesConfirmes > 1 ? "élèves confirmés" : "élève confirmé"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
