import { clerkClient } from "@clerk/nextjs/server"
import { prisma } from "@/lib/db"
import { valeursNeutresCompte, verifierAdmissibilite } from "@/lib/anonymisation"

export type ResultatAnonymisation =
  | { ok: true }
  | { ok: false; raison: string }

// US-16 (Loi 25) : remplace les renseignements personnels du compte et de ses
// élèves par des valeurs neutres, puis supprime l'utilisateur chez Clerk.
// Les commandes et paiements sont conservés pour la comptabilité (ENF-05, RM-08).
// Le compteId et le clerkId doivent provenir d'obtenirCompteCourant(), jamais du navigateur.
export async function anonymiserCompte(
  compteId: number,
  clerkId: string,
): Promise<ResultatAnonymisation> {
  const maintenant = new Date()
  // Le clerkId neutre n'est posé qu'après la suppression chez Clerk (voir la fin).
  const { clerkId: clerkIdNeutre, ...neutres } = valeursNeutresCompte(compteId)

  const resultat = await prisma.$transaction(async (tx) => {
    // Même verrou que le panier et la caisse (panier.serveur.ts) : une commande
    // ne peut pas être créée entre la vérification et l'anonymisation.
    await tx.$queryRaw`SELECT 1 FROM "CompteUtilisateur" WHERE "compteId" = ${compteId} FOR UPDATE`

    const compte = await tx.compteUtilisateur.findUnique({
      where: { compteId },
      select: {
        anonymiseLe: true,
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
    return { ok: true as const }
  })
  if (!resultat.ok) return resultat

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
        "Vos données ont été anonymisées, mais la fermeture de votre accès a échoué. Contactez le secrétariat.",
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
