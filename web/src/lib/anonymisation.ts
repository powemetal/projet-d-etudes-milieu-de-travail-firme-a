import { z } from "zod"
import type { NomRole, StatutCommande, StatutInscription } from "@/generated/prisma/enums"

// US-16 (Loi 25) : règles d'admissibilité à l'anonymisation d'un compte parent.
// Fonctions pures, sans accès à la base, pour être testées avec Vitest.

// Le schéma n'a pas de date de fin de session : une session est considérée
// en cours pendant 4 mois après sa date de début.
export const DUREE_SESSION_JOURS = 120

const MS_PAR_JOUR = 24 * 60 * 60 * 1000

export type CommandeAVerifier = {
  statut: StatutCommande
  expireLe: Date
  inscriptions: {
    statut: StatutInscription
    dateDebutSession: Date
  }[]
}

export type ResultatAdmissibilite = { ok: true } | { ok: false; raison: string }

// Une commande en attente de paiement n'est plus active après expireLe (RM-02).
function commandeActive(c: CommandeAVerifier, maintenant: Date): boolean {
  if (c.statut === "EN_COURS_VERSEMENTS" || c.statut === "EN_RETARD") return true
  return c.statut === "EN_ATTENTE_PAIEMENT" && c.expireLe > maintenant
}

function sessionEnCours(dateDebutSession: Date, maintenant: Date): boolean {
  const fin = dateDebutSession.getTime() + DUREE_SESSION_JOURS * MS_PAR_JOUR
  return fin > maintenant.getTime()
}

export function verifierAdmissibilite(
  compte: { roles: readonly NomRole[]; commandes: readonly CommandeAVerifier[] },
  maintenant: Date,
): ResultatAdmissibilite {
  // RM-10 : un professeur ou un administrateur ne peut pas effacer son propre compte.
  if (compte.roles.some((r) => r === "PROFESSEUR" || r === "ADMIN")) {
    return {
      ok: false,
      raison: "Un compte professeur ou administrateur ne peut pas être anonymisé. Contactez le secrétariat.",
    }
  }

  if (compte.commandes.some((c) => commandeActive(c, maintenant))) {
    return {
      ok: false,
      raison:
        "Vous avez une commande en attente de paiement, en versements ou en retard. Réglez-la avant de supprimer vos données.",
    }
  }

  const inscritSessionEnCours = compte.commandes.some(
    (c) =>
      c.statut === "PAYEE" &&
      c.inscriptions.some((i) => i.statut === "CONFIRMEE" && sessionEnCours(i.dateDebutSession, maintenant)),
  )
  if (inscritSessionEnCours) {
    return {
      ok: false,
      raison: "Vos enfants sont inscrits à une session en cours. Contactez le secrétariat.",
    }
  }

  return { ok: true }
}

// Deuxième confirmation : le parent doit taper le mot SUPPRIMER.
export const MOT_CONFIRMATION = "SUPPRIMER"

export const schemaConfirmationAnonymisation = z.object({
  confirmation: z
    .string()
    .trim()
    .refine((v) => v === MOT_CONFIRMATION, `Tapez ${MOT_CONFIRMATION} pour confirmer.`),
})

// Valeurs neutres. Le courriel et le clerkId sont @unique : on y met le compteId.
export function valeursNeutresCompte(compteId: number) {
  return {
    prenom: "Anonyme",
    nom: "Anonyme",
    email: `anonyme-${compteId}@invalid`,
    telephone: null,
    // Contact en cas d'urgence (#108) : renseignement personnel d'un tiers, effacé lui aussi.
    contactUrgenceNom: null,
    contactUrgenceTelephone: null,
    contactUrgenceLien: null,
    clerkId: `anonyme-${compteId}`,
  }
}
