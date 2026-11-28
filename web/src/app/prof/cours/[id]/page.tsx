import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue";
import { lireCoursDuProfesseur, obtenirProfesseurCourant } from "@/lib/prof.serveur";
import IconeEleve from "../../IconeEleve";

export const metadata: Metadata = { title: "Élèves du cours" };
export const dynamic = "force-dynamic";

const schemaId = z.coerce.number().int().positive();

export default async function Page({
  params,
  searchParams,
}: PageProps<"/prof/cours/[id]">) {
  const { professeurId } = await obtenirProfesseurCourant();
  const id = schemaId.safeParse((await params).id);
  if (professeurId === null || !id.success) notFound();

  // Cours inexistant ou d'un autre professeur : même réponse (critère 3 de #53).
  const cours = await lireCoursDuProfesseur(professeurId, id.data);
  if (!cours) notFound();

  // Élève choisi (?eleve=) : seulement parmi les élèves confirmés de ce cours.
  const demande = schemaId.safeParse((await searchParams).eleve);
  const choisi =
    cours.eleves.find((e) => demande.success && e.eleveId === demande.data) ??
    cours.eleves[0];
  const nb = cours.eleves.length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <Link href="/prof" className="text-sm hover:text-SP2">
        ← Mes cours
      </Link>
      <h1 className="mt-2 flex flex-wrap items-center justify-between gap-4 rounded-[var(--rayon-carte)] bg-gradient-to-b from-SP2 to-SP5 px-6 py-4 text-SP3">
        <span className="texte-titre-2">
          {cours.nom} — {formaterJour(cours.jourSemaine)} {formaterHeureCourte(cours.heureDebut)} — {cours.salle}
        </span>
        <span className="texte-titre-2 flex items-center gap-2">
          <span aria-hidden="true">{nb}</span>
          <IconeEleve />
          <span className="sr-only">
            {nb} {nb > 1 ? "élèves confirmés" : "élève confirmé"}
          </span>
        </span>
      </h1>

      {nb === 0 ? (
        <p className="mt-8 text-lg italic">Aucun élève confirmé pour ce cours.</p>
      ) : (
        <div className="mt-8 grid overflow-hidden rounded-[var(--rayon-carte)] lg:grid-cols-[46fr_54fr]">
          <section
            aria-labelledby="titre-eleves"
            className="flex flex-col bg-SP1 px-6 py-8 sm:px-12 sm:py-12"
          >
            <h2 id="titre-eleves" className="texte-titre-2 text-SP4">
              Élèves confirmés
            </h2>
            <ul className="mt-8 flex flex-col gap-6 text-lg italic text-SP3">
              {cours.eleves.map((e) => {
                const actif = e.eleveId === choisi?.eleveId;
                return (
                  <li key={e.eleveId}>
                    <Link
                      href={`/prof/cours/${cours.coursId}?eleve=${e.eleveId}`}
                      scroll={false}
                      aria-current={actif ? "true" : undefined}
                      className={`transition-colors hover:text-SP4 ${actif ? "font-extrabold text-SP4" : ""}`}
                    >
                      {e.prenom} {e.nom}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          {choisi && (
            <section
              aria-labelledby="titre-infos"
              aria-live="polite"
              className="flex flex-col gap-8 bg-SP4 px-6 py-8 sm:px-12 sm:py-12"
            >
              <h2 id="titre-infos" className="texte-titre-2 text-SP1">
                Informations de l&apos;étudiant
              </h2>
              {/* Loi 25 : prénom, nom et âge seulement (#53). */}
              <dl className="flex flex-col gap-6 text-lg italic text-SP1">
                <div>
                  <dt className="font-extrabold text-SP2">Prénom :</dt>
                  <dd>{choisi.prenom}</dd>
                </div>
                <div>
                  <dt className="font-extrabold text-SP2">Nom :</dt>
                  <dd>{choisi.nom}</dd>
                </div>
                <div>
                  <dt className="font-extrabold text-SP2">Âge :</dt>
                  <dd>
                    {choisi.age} {choisi.age > 1 ? "ans" : "an"}
                  </dd>
                </div>
              </dl>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
