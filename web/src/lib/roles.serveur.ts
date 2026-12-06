import { redirect } from "next/navigation"
import type { NomRole } from "@/generated/prisma/enums"
import { obtenirCompteCourant, type CompteCourant } from "@/lib/compte.serveur"
import { aUnDesRoles, ROLES_CLIENT } from "@/lib/roles"

// À appeler au début de chaque server action, route handler et layout protégé (ENF-03).
// Non connecté : redirige vers la connexion; rôle manquant : redirige vers « Accès refusé ».
export async function exigerRole(...roles: NomRole[]): Promise<CompteCourant> {
  const compte = await obtenirCompteCourant()
  if (!compte) redirect("/connexion")
  if (!aUnDesRoles(compte.roles, roles)) redirect("/acces-refuse")
  return compte
}

// Garde des actions client (panier, commandes) : voir ROLES_CLIENT.
export async function exigerClient(): Promise<CompteCourant> {
  return exigerRole(...ROLES_CLIENT)
}
