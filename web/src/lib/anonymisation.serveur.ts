import { clerkClient } from "@clerk/nextjs/server"
import { prisma } from "@/lib/db"
import { valeursNeutresCompte, verifierAdmissibilite } from "@/lib/anonymisation"
import { stripe } from "@/lib/stripe"

export type ResultatAnonymisation =
  | { ok: true }
  // accesNonFerme (#134) : données anonymisées, mais l'utilisateur Clerk existe
  // encore. Le navigateur doit quand même fermer la session.
  | { ok: false; raison: string; accesNonFerme?: true }

type ResultatBase = { ok: true; stripeCustomerId: string | null } | { ok: false; raison: string }

// US-16 (Loi 25) : remplace les renseignements personnels du compte et de ses
// élèves par des valeurs neutres, supprime le client Stripe, puis supprime
// l'utilisateur chez Clerk.
// Les commandes et paiements sont conservés pour la comptabilité (ENF-05, RM-08).
// Le compteId et le clerkId doivent provenir d'obtenirCompteCourant(), jamais du navigateur.
export async function anonymiserCompte(
  compteId: number,
  clerkId: string,
): Promise<ResultatAnonymisation> {
  const maintenant = new Date()
  // Le clerkId neutre n'est posé qu'après la suppression chez Clerk (voir la fin).
  const { clerkId: clerkIdNeutre, ...neutres } = valeursNeutresCompte(compteId)

  let resultat: ResultatBase
  try {
    resultat = await anonymiserDansLaBase(compteId, maintenant, neutres)
  } catch (e) {
    // Base en échec : la transaction est annulée, rien n'a changé.
    console.error(`Anonymisation du compte ${compteId} : transaction annulée`, e)
    return {
      ok: false,
      raison: "La suppression de vos données n'a pas pu être faite. Rien n'a été modifié. Réessayez plus tard.",
    }
  }
  if (!resultat.ok) return resultat

  // #136 : le client Stripe (courriel, nom, cartes) est supprimé après la
  // transaction, pour ne pas garder le verrou du compte ni une connexion à la
  // base pendant un appel réseau (délai de 5 s d'une transaction Prisma).
  // stripeCustomerId n'est vidé qu'après une suppression réussie. En cas
  // d'échec, il reste en base, ce qui laisse une trace durable : la requête
  // anonymiseLe IS NOT NULL AND stripeCustomerId IS NOT NULL donne les clients
  // Stripe à purger. Nos données sont déjà anonymisées : l'échec n'annule rien.
  // Sans effet de bord : obtenirCompteCourant() refuse un compte anonymisé, donc
  // ni le paiement ni le portail ne relisent cet identifiant.
  if (resultat.stripeCustomerId) {
    try {
      await supprimerClientStripe(resultat.stripeCustomerId)
      await prisma.compteUtilisateur.update({ where: { compteId }, data: { stripeCustomerId: null } })
    } catch (e) {
      console.error(
        `Anonymisation du compte ${compteId} : client Stripe ${resultat.stripeCustomerId} non supprimé, gardé dans stripeCustomerId pour la purge`,
        e,
      )
    }
  }

  // Après la transaction : nos données sont anonymisées. Si Clerk échoue, le
  // compte garde son vrai clerkId et anonymiseLe : obtenirCompteCourant() le
  // traite comme « non connecté » et ne le recrée pas (revue de #32).
  try {
    const client = await clerkClient()
    await client.users.deleteUser(clerkId)
  } catch (e) {
    console.error(`Anonymisation du compte ${compteId} : échec de la suppression Clerk`, e)
    return {
      ok: false,
      raison:
        "Vos données ont été anonymisées, mais la fermeture de votre accès a échoué. Votre session est fermée sur cet appareil. Contactez le secrétariat pour fermer votre accès.",
      accesNonFerme: true,
    }
  }

  // L'utilisateur Clerk n'existe plus : le lien vers lui peut être effacé. Un
  // échec ici est sans risque (ce clerkId ne peut plus se connecter).
  try {
    await prisma.compteUtilisateur.update({
      where: { compteId },
      data: { clerkId: clerkIdNeutre },
    })
  } catch (e) {
    console.error(`Anonymisation du compte ${compteId} : clerkId neutre non enregistré`, e)
  }
  return { ok: true }
}

// Transaction : vérifie l'admissibilité, remplace les données du compte et de
// ses élèves et annule le panier. Retourne le client Stripe à supprimer ensuite.
function anonymiserDansLaBase(
  compteId: number,
  maintenant: Date,
  neutres: Omit<ReturnType<typeof valeursNeutresCompte>, "clerkId">,
): Promise<ResultatBase> {
  return prisma.$transaction(async (tx) => {
    // Même verrou que le panier et la caisse (panier.serveur.ts) : une commande
    // ne peut pas être créée entre la vérification et l'anonymisation.
    await tx.$queryRaw`SELECT 1 FROM "CompteUtilisateur" WHERE "compteId" = ${compteId} FOR UPDATE`

    const compte = await tx.compteUtilisateur.findUnique({
      where: { compteId },
      select: {
        anonymiseLe: true,
        stripeCustomerId: true,
        roles: { select: { role: { select: { nom: true } } } },
        commandes: {
          select: {
            statut: true,
            expireLe: true,
            inscriptions: {
              select: { statut: true, cours: { select: { dateDebutSession: true } } },
            },
          },
        },
      },
    })
    if (!compte) return { ok: false as const, raison: "Compte introuvable." }
    if (compte.anonymiseLe) return { ok: false as const, raison: "Ce compte est déjà anonymisé." }

    const admissibilite = verifierAdmissibilite(
      {
        roles: compte.roles.map((r) => r.role.nom),
        commandes: compte.commandes.map((c) => ({
          statut: c.statut,
          expireLe: c.expireLe,
          inscriptions: c.inscriptions.map((i) => ({
            statut: i.statut,
            dateDebutSession: i.cours.dateDebutSession,
          })),
        })),
      },
      maintenant,
    )
    if (!admissibilite.ok) return admissibilite

    await tx.compteUtilisateur.update({
      where: { compteId },
      // Le vrai clerkId est gardé : si la suppression Clerk échoue, le compte reste
      // trouvé (et refusé, anonymiseLe) au lieu d'être recréé avec les vraies données.
      // stripeCustomerId est gardé jusqu'à la suppression chez Stripe (#136, après la transaction).
      data: { ...neutres, anonymiseLe: maintenant },
    })
    // Profil du titulaire (US-17) : sa date de naissance est facultative.
    await tx.eleve.updateMany({
      where: { compteId, estTitulaire: true },
      data: { prenom: "Anonyme", nom: "Anonyme", dateNaissance: null },
    })
    // Enfants : la contrainte Eleve_dateNaissance_enfant_check exige une date.
    // Elle est généralisée au 1er janvier de l'année de naissance : sans nom, elle
    // n'identifie plus l'enfant, et l'âge reste à peu près juste dans l'historique.
    await tx.$executeRaw`
      UPDATE "Eleve"
      SET "prenom" = 'Anonyme', "nom" = 'Anonyme',
          "dateNaissance" = date_trunc('year', "dateNaissance")::date
      WHERE "compteId" = ${compteId} AND NOT "estTitulaire"`
    // #135 : le motif d'une demande de remboursement est du texte libre (nom,
    // santé). Il est neutralisé; montant, statut et dates restent (ENF-05).
    await tx.demandeRemboursement.updateMany({
      where: { commande: { compteId } },
      data: { motif: "Motif anonymisé" },
    })
    // Un panier n'est pas une commande comptable : il est annulé avec ses
    // inscriptions (comme RM-02 dans panier.serveur.ts), jamais supprimé.
    await tx.inscriptionEleve.updateMany({
      where: { commande: { compteId, statut: "PANIER" }, statut: "EN_ATTENTE_PAIEMENT" },
      data: { statut: "ANNULEE" },
    })
    await tx.commande.updateMany({
      where: { compteId, statut: "PANIER" },
      data: { statut: "ANNULEE" },
    })
    // Les paiements et reçus restent chez Stripe pour la comptabilité, comme nos
    // commandes. Pas d'abonnement actif : l'admissibilité refuse les versements en cours.
    return { ok: true as const, stripeCustomerId: compte.stripeCustomerId }
  })
}

// Un client déjà supprimé n'est pas une erreur. Une autre erreur (Stripe lent ou
// indisponible) est réessayée une fois avant d'être signalée.
async function supprimerClientStripe(customerId: string): Promise<void> {
  for (let essai = 1; ; essai++) {
    try {
      await stripe().customers.del(customerId)
      return
    } catch (e) {
      if ((e as { code?: string }).code === "resource_missing") return
      if (essai >= 2) throw e
    }
  }
}
