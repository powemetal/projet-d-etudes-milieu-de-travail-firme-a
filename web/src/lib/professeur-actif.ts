import type { Prisma } from "@/generated/prisma/client"

// #149 : « retirer » un professeur garde sa ligne Professeur (ses cours passés
// y restent rattachés) et ne lui enlève que le rôle PROFESSEUR. Un professeur
// actif est donc un professeur dont le compte a encore ce rôle.
export const FILTRE_PROFESSEUR_ACTIF: Prisma.ProfesseurWhereInput = {
  compte: { roles: { some: { role: { nom: "PROFESSEUR" } } } },
}
