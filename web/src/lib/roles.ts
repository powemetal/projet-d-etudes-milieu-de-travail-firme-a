import type { NomRole } from "@/generated/prisma/enums"

// Un compte peut cumuler plusieurs rôles (RM-10) : un seul suffit.
export function aUnDesRoles(rolesCompte: readonly NomRole[], requis: readonly NomRole[]): boolean {
  return requis.some((r) => rolesCompte.includes(r))
}

// Droits de client (catalogue, panier, commandes) : tout compte connecté, quel que
// soit son rôle. Les rôles se cumulent (RM-10) : un membre du personnel peut aussi
// inscrire ses enfants, même sans le rôle PARENT (ex. compte ADMIN créé à la main).
export const ROLES_CLIENT: readonly NomRole[] = ["PARENT", "PROFESSEUR", "ADMIN"]
