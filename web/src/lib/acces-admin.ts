import { notFound } from "next/navigation"

// TEMPORAIRE : à remplacer par la vérification du rôle ADMIN via Clerk (#60).
// Tant que l'authentification n'est pas fusionnée, l'accès n'est ouvert qu'en
// développement; en production, la section admin reste fermée.
export async function estAdmin(): Promise<boolean> {
  return process.env.NODE_ENV !== "production"
}

// Point d'entrée unique de la protection admin : à appeler dans le layout
// /admin et au début de chaque Server Action admin.
export async function exigerAdmin(): Promise<void> {
  if (!(await estAdmin())) notFound()
}
