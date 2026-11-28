import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue";
import { listerElevesDuCompte } from "@/lib/eleves.serveur";
import AjoutEleve from "./eleves/AjoutEleve";
import CarteEleve, { type DonneesCarteEleve } from "./eleves/CarteEleve";
import { libelleStatutInscription } from "./eleves/statut";

// dateNaissance est stockée en @db.Date (minuit UTC) : on l'affiche en UTC.
const formatDateNaissance = new Intl.DateTimeFormat("fr-CA", {
  dateStyle: "long",
  timeZone: "UTC",
});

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

  // Le compteId vient du compte connecté : un parent ne voit que ses enfants.
  const eleves: DonneesCarteEleve[] = (
    await listerElevesDuCompte(compte.compteId)
  ).map((e) => ({
    eleveId: e.eleveId,
    prenom: e.prenom,
    nom: e.nom,
    dateNaissanceIso: e.dateNaissance.toISOString().slice(0, 10),
    dateNaissanceAffichee: formatDateNaissance.format(e.dateNaissance),
    cours: e.inscriptions.map((i) => ({
      cle: i.inscriptionId,
      ligne: `${i.cours.nom} — ${formaterJour(i.cours.jourSemaine)} ${formaterHeureCourte(i.cours.heureDebut)} — ${i.cours.salle.nom}`,
      professeur: `${i.cours.professeur.compte.prenom} ${i.cours.professeur.compte.nom}`,
      statut: libelleStatutInscription(i.statut, i.commande.expireLe),
    })),
  }));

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
        <div className="mt-4 flex flex-col gap-4">
          {eleves.length === 0 && (
            <p>Aucun enfant enregistré.</p>
          )}
          {eleves.map((e) => (
            <CarteEleve key={e.eleveId} eleve={e} />
          ))}
          <AjoutEleve />
        </div>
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
