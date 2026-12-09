import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { formaterHeureCourte, formaterJour } from "@/lib/catalogue";
import { estAdulte } from "@/lib/age";
import { listerElevesDuCompte } from "@/lib/eleves.serveur";
import CarteTitulaire, { type ContactUrgence } from "./CarteTitulaire";
import AjoutEleve from "./eleves/AjoutEleve";
import AjoutTitulaire from "./eleves/AjoutTitulaire";
import CarteEleve, { type DonneesCarteEleve } from "./eleves/CarteEleve";
import { libelleStatutInscription } from "./eleves/statut";

export const metadata: Metadata = { title: "Mon espace client" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  // #108 : valeurs vides affichées « Non renseigné » par la carte.
  const contactUrgence: ContactUrgence = {
    nom: compte.contactUrgenceNom,
    telephone: compte.contactUrgenceTelephone,
    lien: compte.contactUrgenceLien,
  };

  // Le compteId vient du compte connecté : un parent ne voit que ses élèves
  // et son propre profil d'élève (titulaire, US-17).
  const profils = await listerElevesDuCompte(compte.compteId);
  const versCarte = (e: (typeof profils)[number]): DonneesCarteEleve => ({
    eleveId: e.eleveId,
    prenom: e.prenom,
    nom: e.nom,
    // Absente pour le titulaire (US-17, Loi 25).
    dateNaissanceIso: e.dateNaissance?.toISOString().slice(0, 10) ?? "",
    categorie: estAdulte(e.dateNaissance) ? "Adulte" : "Enfant",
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
  });
  const profilTitulaire = profils.find((e) => e.estTitulaire);
  const titulaire = profilTitulaire ? versCarte(profilTitulaire) : null;
  const eleves = profils.filter((e) => !e.estTitulaire).map(versCarte);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="texte-titre-1 text-SP1">Mon espace client</h1>
        {/* #74 : historique des commandes, reçus et versements. */}
        <Link
          href="/espace-client/commandes"
          className="texte-titre-2 rounded-[var(--rayon-bouton)] bg-SP5 px-8 py-3 text-SP3 transition-colors hover:text-SP4"
        >
          Mes commandes
        </Link>
      </div>

      <div className="mt-8 flex flex-col gap-10">
        <CarteTitulaire
          prenom={compte.prenom}
          nom={compte.nom}
          email={compte.email}
          telephone={compte.telephone}
          contactUrgence={contactUrgence}
        />

        {/* US-17 : le titulaire peut s'inscrire lui-même à un cours. */}
        {titulaire ? (
          <section aria-labelledby="titre-mes-cours" className="flex flex-col gap-10">
            <h2 id="titre-mes-cours" className="texte-titre-1 text-SP1">
              Mes cours
            </h2>
            <CarteEleve eleve={titulaire} titulaire />
          </section>
        ) : (
          <AjoutTitulaire />
        )}

        <section aria-labelledby="titre-eleves" className="flex flex-col gap-10">
          <h2 id="titre-eleves" className="sr-only">
            Mes élèves
          </h2>
          {eleves.length === 0 && (
            <p className="text-center texte-corps-italique text-SP1">Aucun élève enregistré.</p>
          )}
          {eleves.map((e) => (
            <CarteEleve key={e.eleveId} eleve={e} />
          ))}
          <AjoutEleve />
        </section>

        {/* US-16 (Loi 25) : première étape de la suppression des données. */}
        <p className="text-center texte-corps-taille text-SP1">
          <Link href="/espace-client/supprimer-donnees" className="underline">
            Supprimer mes données personnelles
          </Link>
        </p>
      </div>
    </div>
  );
}
