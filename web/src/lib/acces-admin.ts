import { exigerRole } from "@/lib/roles.serveur"

// Point d'entrée unique de la protection admin : à appeler dans le layout
// /admin et au début de chaque Server Action admin (rôle ADMIN requis).
export async function exigerAdmin() {
  return exigerRole("ADMIN")
}
