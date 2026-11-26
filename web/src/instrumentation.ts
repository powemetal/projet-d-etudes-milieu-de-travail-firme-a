// Valide les variables d'environnement au démarrage du serveur (échec explicite si l'une manque).
export async function register() {
  await import("@/lib/env")
}
