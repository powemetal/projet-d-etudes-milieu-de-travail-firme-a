import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue";
import { listerElevesDuCompte } from "@/lib/eleves.serveur";
import CarteTitulaire, { type ContactUrgence } from "./CarteTitulaire";
import AjoutEleve from "./eleves/AjoutEleve";
import CarteEleve, { type DonneesCarteEleve } from "./eleves/CarteEleve";
import { libelleStatutInscription } from "./eleves/statut";

export const metadata: Metadata = { title: "Mon espace client" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  // Le schéma ne contient pas encore le contact d'urgence (ticket #108) :
  // valeurs par défaut, affichées « Non renseigné ».
  const contactUrgence: ContactUrgence = { nom: null, telephone: null, lien: null };

  // Le compteId vient du compte connecté : un parent ne voit que ses enfants.
  const eleves: DonneesCarteEleve[] = (
    await listerElevesDuCompte(compte.compteId)
  ).map((e) => ({
    eleveId: e.eleveId,
    prenom: e.prenom,
    nom: e.nom,
    dateNaissanceIso: e.dateNaissance.toISOString().slice(0, 10),
    cours: e.inscriptions.map((i) => ({
      cle: i.inscriptionId,
      titre: [
        i.cours.nom,
        `${formaterJour(i.cours.jourSemaine)} ${formaterHeureCourte(i.cours.heureDebut)}`,
        i.cours.salle.nom,
        `${i.cours.dureeMinutes} mins`,
      ].join(" • "),
      professeur: `${i.cours.professeur.compte.prenom} ${i.cours.professeur.compte.nom}`,
      statut: libelleStatutInscription(i.statut, i.commande.expireLe),
    })),
  }));

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texte-titre-1 text-SP1">Mon espace client</h1>

      <div className="mt-8 flex flex-col gap-10">
        <CarteTitulaire
          prenom={compte.prenom}
          nom={compte.nom}
          email={compte.email}
          telephone={compte.telephone}
          contactUrgence={contactUrgence}
        />

        <section aria-labelledby="titre-enfants" className="flex flex-col gap-10">
          <h2 id="titre-enfants" className="sr-only">
            Mes enfants
          </h2>
          {eleves.length === 0 && (
            <p className="text-center text-lg italic text-SP1">Aucun enfant enregistré.</p>
          )}
          {eleves.map((e) => (
            <CarteEleve key={e.eleveId} eleve={e} />
          ))}
          <AjoutEleve />
        </section>
      </div>
    </div>
  );
}
