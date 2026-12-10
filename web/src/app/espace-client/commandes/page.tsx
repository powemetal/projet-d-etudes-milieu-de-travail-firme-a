import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formaterMontant } from "@/lib/catalogue";
import { listerCommandesDuCompte, type CommandeHistorique } from "@/lib/commande.serveur";
import { obtenirCompteCourant } from "@/lib/compte.serveur";
import {
  lireAnnulationsVersementsDuCompte,
  lireRemboursementsDuCompte,
  type AnnulationVersements,
  type RemboursementInscription,
} from "@/lib/demande-remboursement.serveur";
import { MESSAGE_VERSEMENTS, libelleStatutDemande } from "@/lib/remboursement";
import { libelleStatutCommande, libelleStatutPaiement } from "@/lib/statut-commande";
import { gererCarte, ouvrirRecu } from "./actions";
import FormulaireAnnulationVersements from "./FormulaireAnnulationVersements";
import FormulaireRemboursement from "./FormulaireRemboursement";

export const metadata: Metadata = { title: "Mes commandes" };
export const dynamic = "force-dynamic";

const classeCarte =
  "rounded-[var(--rayon-carte)] border-2 border-SP5 bg-white px-6 py-6 sm:px-10";
const classeBouton =
  "texte-titre-2 rounded-[var(--rayon-bouton)] bg-SP5 px-8 py-3 text-center text-SP3 transition-colors hover:text-SP4";

const formatDate = new Intl.DateTimeFormat("fr-CA", {
  timeZone: "America/Toronto",
  dateStyle: "long",
});
// dateEcheance est une date sans heure (@db.Date), stockée à minuit UTC.
const formatEcheance = new Intl.DateTimeFormat("fr-CA", { timeZone: "UTC", dateStyle: "long" });

// #74 : historique des commandes du parent connecté (cahier § 6, écran Compte).
export default async function Page({ searchParams }: PageProps<"/espace-client/commandes">) {
  const compte = await obtenirCompteCourant();
  if (!compte) redirect("/connexion");

  // Filtrées par compteId : un parent ne voit que ses commandes.
  const commandes = await listerCommandesDuCompte(compte.compteId);
  // US-11 (#76) : état des demandes de remboursement, filtré par le même compte.
  const remboursements = await lireRemboursementsDuCompte(compte.compteId);
  const annulations = await lireAnnulationsVersementsDuCompte(compte.compteId);
  const parametres = await searchParams;
  const recuIndisponible = parametres.recu === "indisponible";
  const portailIndisponible = parametres.portail === "indisponible";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texte-titre-1 text-SP1">Mes commandes</h1>
      <Link href="/espace-client" className="mt-2 inline-block texte-corps-taille underline">
        Retour à mon espace client
      </Link>

      {recuIndisponible && (
        <p role="alert" className="mt-6 text-[1.5em] font-bold text-red-700">
          Ce reçu n&apos;est pas disponible pour le moment.
        </p>
      )}
      {portailIndisponible && (
        <p role="alert" className="mt-6 text-[1.5em] font-bold text-red-700">
          La gestion de la carte est momentanément indisponible. Réessayez dans un instant.
        </p>
      )}

      {commandes.length === 0 ? (
        <section className={`mt-8 ${classeCarte}`}>
          <p className="texte-corps-taille">Aucune inscription active.</p>
          <Link href="/cours" className={`${classeBouton} mt-6 inline-block`}>
            Voir les cours
          </Link>
        </section>
      ) : (
        <ul className="mt-8 flex flex-col gap-8">
          {commandes.map((c) => (
            <li key={c.commandeId}>
              <CarteCommande commande={c} remboursements={remboursements} annulations={annulations} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CarteCommande({
  commande: c,
  remboursements,
  annulations,
}: {
  commande: CommandeHistorique;
  remboursements: Record<number, RemboursementInscription>;
  annulations: Record<number, AnnulationVersements>;
}) {
  const versements = c.modePaiement === "VERSEMENTS_MENSUELS";
  return (
    <article aria-labelledby={`commande-${c.commandeId}`} className={classeCarte}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id={`commande-${c.commandeId}`} className="texte-titre-2 text-SP1">
          Commande {c.numero}
        </h2>
        <p className="texte-corps-taille font-bold">{libelleStatutCommande(c.statut)}</p>
      </div>
      <p className="texte-corps-taille">Passée le {formatDate.format(c.creeLe)}</p>

      {/* Cahier § 6 : état d'erreur d'un versement refusé. */}
      {c.statut === "EN_RETARD" && (
        <p role="alert" className="mt-4 text-[1.5em] font-bold text-red-700">
          Paiement refusé — veuillez vérifier votre carte.
        </p>
      )}

      {/* #72 : changer la carte des prochains prélèvements (portail Stripe, RM-06). */}
      {(c.statut === "EN_COURS_VERSEMENTS" || c.statut === "EN_RETARD") && (
        <form action={gererCarte} className="mt-4">
          <button type="submit" className={classeBouton}>
            Gérer ma carte
          </button>
        </form>
      )}

      <ul className="mt-4 flex flex-col gap-1 texte-corps-taille">
        {c.inscriptions.map((i) => (
          <li key={i.inscriptionId}>
            <div className="flex justify-between gap-4">
              <span>
                {i.eleve.prenom} {i.eleve.nom} — {i.nomCoursSnapshot}
              </span>
              <span>{formaterMontant(i.prixInscriptionCents)}</span>
            </div>
            {!versements && remboursements[i.inscriptionId] && (
              <BlocRemboursement inscriptionId={i.inscriptionId} info={remboursements[i.inscriptionId]} />
            )}
          </li>
        ))}
      </ul>

      {/* #146 (RM-06) : demande d'annulation des versements, validée par un ADMIN. */}
      {versements && <BlocAnnulationVersements commande={c} info={annulations[c.commandeId]} />}

      {/* Montants figés à la caisse (RM-08), jamais recalculés ici. */}
      <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-t-2 border-SP5 pt-4 texte-corps-taille">
        <Ligne libelle="Sous-total" cents={c.sousTotalCents} />
        {c.rabaisCents > 0 && <Ligne libelle="Rabais fratrie (10 % sur les cours pour enfants)" cents={-c.rabaisCents} />}
        <Ligne libelle="TPS (5 %)" cents={c.tpsCents} />
        <Ligne libelle="TVQ (9,975 %)" cents={c.tvqCents} />
        <Ligne libelle="Total" cents={c.totalCents} gras />
      </dl>

      <h3 className="mt-6 texte-corps-taille font-extrabold">
        {versements ? "Versements mensuels" : "Paiement"}
      </h3>
      <ul className="mt-2 flex flex-col gap-2 texte-corps-taille">
        {c.paiements
          .filter((p) => !(versements && c.statut === "REMBOURSEE" && p.statut === "EN_ATTENTE"))
          .map((p, index) => (
          <li key={p.paiementId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span>
              {versements ? `Versement ${index + 1} — ` : ""}
              {formatEcheance.format(p.dateEcheance)} : {formaterMontant(p.montantCents)} (
              {libelleStatutPaiement(p.statut)})
            </span>
            {p.recuDisponible && (
              <form action={ouvrirRecu.bind(null, p.paiementId)}>
                <button type="submit" className="underline">
                  Voir le reçu
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </article>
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

function BlocAnnulationVersements({
  commande,
  info,
}: {
  commande: CommandeHistorique;
  info: AnnulationVersements | undefined;
}) {
  // Commande payée en entier, remboursée, etc. : seul le secrétariat peut intervenir.
  if (!info) return <p className="mt-4 texte-corps-taille">{MESSAGE_VERSEMENTS}</p>;
  const { etat, demandes } = info;
  return (
    <div className="mt-4 texte-corps-taille">
      {demandes.map((d) => (
        <p key={d.demandeId}>
          Demande d&apos;annulation du {formatDate.format(d.demandeLe)} : {formaterMontant(d.montantCents)} (
          {libelleStatutDemande(d.statut)})
        </p>
      ))}
      {etat.possible ? (
        <FormulaireAnnulationVersements
          commandeId={commande.commandeId}
          montantCents={etat.montantCents}
          classeBouton={classeBouton}
        />
      ) : (
        etat.raison === "DELAI" && <p>{etat.message}</p>
      )}
      {!etat.possible && etat.raison === "NON_REMBOURSABLE" && demandes.length === 0 && (
        <p>{MESSAGE_VERSEMENTS}</p>
      )}
    </div>
  );
}

// US-11 (#76) : demandes passées et bouton de demande d'une inscription.
function BlocRemboursement({ inscriptionId, info }: { inscriptionId: number; info: RemboursementInscription }) {
  const { etat, demandes } = info;
  return (
    <div className="mb-2">
      {demandes.map((d) => (
        <p key={d.demandeId}>
          Demande de remboursement du {formatDate.format(d.demandeLe)} : {formaterMontant(d.montantCents)} (
          {libelleStatutDemande(d.statut)})
        </p>
      ))}
      {etat.possible ? (
        <FormulaireRemboursement
          inscriptionId={inscriptionId}
          taux={etat.taux}
          montantCents={etat.montantCents}
          classeBouton={classeBouton}
        />
      ) : (
        etat.raison === "DELAI" && (
          <div className="mt-2 flex flex-col items-start gap-2">
            <button type="button" disabled aria-describedby={`delai-${inscriptionId}`} className="cursor-not-allowed underline opacity-60">
              Demander un remboursement
            </button>
            <p id={`delai-${inscriptionId}`}>{etat.message}</p>
          </div>
        )
      )}
    </div>
  );
}
