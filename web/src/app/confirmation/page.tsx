import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { formaterMontant } from "@/lib/catalogue";
import { lireCommandeDeSession, type CommandePayeeDetail } from "@/lib/commande.serveur";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import { ouvrirRecu } from "@/app/espace-client/commandes/actions";
import Rafraichissement from "./Rafraichissement";

export const metadata: Metadata = { title: "Confirmation de paiement" };
export const dynamic = "force-dynamic";

const schemaParametres = z.object({
  session_id: z.string().regex(/^cs_[A-Za-z0-9_]+$/),
});

const classeCarte =
  "mt-8 max-w-2xl rounded-[var(--rayon-carte)] border-2 border-SP5 bg-white px-6 py-6 sm:px-10";
const classeBouton =
  "texte-titre-2 rounded-[var(--rayon-bouton)] bg-SP5 px-10 py-3 text-SP3 transition-colors hover:text-SP4";

// #68 : retour de Stripe Checkout après un paiement (success_url). Le statut
// vient de la base, mise à jour par le webhook signé : la page n'écrit rien.
export default async function Page({ searchParams }: PageProps<"/confirmation">) {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  const parametres = schemaParametres.safeParse(await searchParams);
  if (!parametres.success) redirect("/panier");

  // Filtrée par compteId : la session d'un autre compte est introuvable.
  const commande = await lireCommandeDeSession(compte.compteId, parametres.data.session_id);
  if (!commande) redirect("/panier");

  if (commande.statut === "PAYEE" || commande.statut === "EN_COURS_VERSEMENTS") {
    return (
      <Gabarit titre="Paiement confirmé">
        <Recapitulatif commande={commande} />
        {commande.modePaiement === "VERSEMENTS_MENSUELS" && (
          <Echeancier paiements={commande.paiements} />
        )}
        <p className="mt-4 texte-corps-taille">
          Vos inscriptions sont confirmées. Votre reçu peut être consulté ci-dessous; un courriel de reçu peut aussi
          être envoyé à{" "}
          <span className="font-bold break-all">{compte.email}</span>.
        </p>
        <LiensRecus paiements={commande.paiements} />
      </Gabarit>
    );
  }

  if (commande.statut === "EN_ATTENTE_PAIEMENT") {
    return (
      <Gabarit titre="Traitement en cours">
        <section aria-live="polite" className={classeCarte}>
          <h2 className="texte-titre-2 text-SP1">Commande {commande.numero}</h2>
          <p className="mt-2 texte-corps-taille">
            Nous attendons la confirmation de Stripe. Cette page se met à jour
            automatiquement dans quelques secondes.
          </p>
          <Rafraichissement />
        </section>
      </Gabarit>
    );
  }

  // Paiement reçu après l'expiration de la réservation, places reprises entre-temps.
  if (commande.statut === "REMBOURSEE") {
    return (
      <Gabarit titre="Paiement remboursé">
        <section className={classeCarte}>
          <h2 className="texte-titre-2 text-SP1">Commande {commande.numero}</h2>
          <p className="mt-2 texte-corps-taille">
            Votre réservation avait expiré et les places ont été prises avant la
            réception de votre paiement. Le montant de{" "}
            {formaterMontant(commande.totalCents)} vous est remboursé en entier.
          </p>
        </section>
      </Gabarit>
    );
  }

  return (
    <Gabarit titre="Réservation expirée">
      <section className={classeCarte}>
        <h2 className="texte-titre-2 text-SP1">Commande {commande.numero}</h2>
        <p className="mt-2 texte-corps-taille">
          Cette réservation n&apos;est plus active et aucun paiement n&apos;a été
          enregistré. Vous pouvez choisir vos cours de nouveau.
        </p>
      </section>
    </Gabarit>
  );
}

function Gabarit({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="texte-titre-1 text-SP1">{titre}</h1>
      {children}
      <div className="mt-8 flex flex-wrap gap-4">
        <Link href="/espace-client" className={classeBouton}>
          Voir mon espace client
        </Link>
        <Link href="/cours" className={classeBouton}>
          Voir les cours
        </Link>
      </div>
    </div>
  );
}

// Montants figés à la caisse (RM-08), jamais recalculés ici.
function Recapitulatif({ commande }: { commande: CommandePayeeDetail }) {
  return (
    <section aria-labelledby="titre-commande" className={classeCarte}>
      <h2 id="titre-commande" className="texte-titre-2 text-SP1">
        Commande {commande.numero}
      </h2>
      <ul className="mt-4 flex flex-col gap-1 texte-corps-taille">
        {commande.inscriptions.map((i) => (
          <li key={i.inscriptionId} className="flex justify-between gap-4">
            <span>
              {i.eleve.prenom} {i.eleve.nom} — {i.nomCoursSnapshot}
            </span>
            <span>{formaterMontant(i.prixInscriptionCents)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-t-2 border-SP5 pt-4 texte-corps-taille">
        <Ligne libelle="Sous-total" cents={commande.sousTotalCents} />
        {commande.rabaisCents > 0 && (
          <Ligne libelle="Rabais fratrie (10 % sur les cours pour enfants)" cents={-commande.rabaisCents} />
        )}
        <Ligne libelle="TPS (5 %)" cents={commande.tpsCents} />
        <Ligne libelle="TVQ (9,975 %)" cents={commande.tvqCents} />
        <Ligne
          libelle={commande.modePaiement === "VERSEMENTS_MENSUELS" ? "Total" : "Total payé"}
          cents={commande.totalCents}
          gras
        />
      </dl>
    </section>
  );
}

const formatDate = new Intl.DateTimeFormat("fr-CA", {
  timeZone: "UTC", // dateEcheance est une date sans heure (@db.Date)
  day: "numeric",
  month: "long",
  year: "numeric",
});

// #70 : 3 versements prélevés automatiquement chaque mois, puis arrêt (RM-04).
function Echeancier({ paiements }: { paiements: CommandePayeeDetail["paiements"] }) {
  return (
    <section aria-labelledby="titre-versements" className={classeCarte}>
      <h2 id="titre-versements" className="texte-titre-2 text-SP1">
        Vos 3 versements mensuels
      </h2>
      <ol className="mt-4 flex flex-col gap-1 texte-corps-taille">
        {paiements.map((p, i) => (
          <li key={p.paiementId} className="flex justify-between gap-4">
            <span>
              Versement {i + 1} — {formatDate.format(p.dateEcheance)}
            </span>
            <span>
              {formaterMontant(p.montantCents)} ({p.statut === "PAYE" ? "payé" : "à venir"})
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 texte-corps-taille">
        Les versements suivants sont prélevés automatiquement sur la même carte, puis
        les prélèvements s&apos;arrêtent.
      </p>
    </section>
  );
}

// US-10 : lien vers le reçu Stripe des versements déjà payés (plan B si le
// courriel n'arrive pas, notamment en mode test).
function LiensRecus({ paiements }: { paiements: CommandePayeeDetail["paiements"] }) {
  const payes = paiements.filter((p) => p.recuDisponible);
  if (payes.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-4 texte-corps-taille">
      {payes.map((p) => (
        <form key={p.paiementId} action={ouvrirRecu.bind(null, p.paiementId)}>
          <button type="submit" className="font-bold underline">
            Voir le reçu ({formaterMontant(p.montantCents)})
          </button>
        </form>
      ))}
    </div>
  );
}

function Ligne({ libelle, cents, gras = false }: { libelle: string; cents: number; gras?: boolean }) {
  const classe = gras ? "font-extrabold" : "";
  return (
    <>
      <dt className={classe}>{libelle}</dt>
      <dd className={`text-right ${classe}`}>{formaterMontant(cents)}</dd>
    </>
  );
}
