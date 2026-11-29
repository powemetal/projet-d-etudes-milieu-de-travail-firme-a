import { prisma } from "@/lib/db"
import type { Prisma } from "@/generated/prisma/client"

// RM-01 : une inscription est active si elle est confirmée, ou en attente de
// paiement avec une commande non expirée.
export function filtreInscriptionActive(maintenant: Date): Prisma.InscriptionEleveWhereInput {
  return {
    OR: [
      { statut: "CONFIRMEE" },
      { statut: "EN_ATTENTE_PAIEMENT", commande: { expireLe: { gt: maintenant } } },
    ],
  }
}

const selectionEleve = (maintenant: Date) => ({
  eleveId: true,
  prenom: true,
  nom: true,
  dateNaissance: true,
  consentementLe: true,
  estTitulaire: true,
  inscriptions: {
    where: filtreInscriptionActive(maintenant),
    orderBy: { dateInscription: "asc" as const },
    select: {
      inscriptionId: true,
      statut: true,
      commande: { select: { expireLe: true } },
      cours: {
        select: {
          coursId: true,
          nom: true,
          jourSemaine: true,
          heureDebut: true,
          dureeMinutes: true,
          salle: { select: { nom: true } },
          professeur: {
            select: { compte: { select: { prenom: true, nom: true } } },
          },
        },
      },
    },
  },
}) satisfies Prisma.EleveSelect

export type EleveDuCompte = Prisma.EleveGetPayload<{
  select: ReturnType<typeof selectionEleve>
}>

// Élèves d'un compte (titulaire en premier, puis tri par prénom) avec leurs inscriptions actives (RM-01) et le cours associé.
// Le compteId doit provenir du compte connecté (obtenirCompteCourant), jamais du navigateur.
export async function listerElevesDuCompte(compteId: number): Promise<EleveDuCompte[]> {
  return prisma.eleve.findMany({
    where: { compteId },
    orderBy: [{ estTitulaire: "desc" }, { prenom: "asc" }, { nom: "asc" }],
    select: selectionEleve(new Date()),
  })
}
