import type { NomRole } from "@/generated/prisma/enums"

// Un compte peut cumuler plusieurs rôles (RM-10) : un seul suffit.
export function aUnDesRoles(rolesCompte: readonly NomRole[], requis: readonly NomRole[]): boolean {
  return requis.some((r) => rolesCompte.includes(r))
}
