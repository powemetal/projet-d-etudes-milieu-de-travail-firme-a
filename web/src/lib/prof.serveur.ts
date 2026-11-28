import { prisma } from "@/lib/db"
import { calculerAge } from "@/lib/age"
import type { CompteCourant } from "@/lib/compte.serveur"
import type { JourSemaine } from "@/generated/prisma/enums"
import { exigerRole } from "@/lib/roles.serveur"

// Espace prof (US-14, #53). Toutes les lectures sont filtrées par le professeur
// du compte connecté, jamais par un identifiant venu du navigateur (ENF-03).

// « Élèves confirmés » : inscriptions payées seulement (pas les réservations).
const INSCRIPTION_CONFIRMEE = { statut: "CONFIRMEE" } as const

export type ProfesseurCourant = {
  compte: CompteCourant
  // null : le compte a le rôle PROFESSEUR sans fiche Professeur (aucun cours).
  professeurId: number | null
}

// Non connecté → /connexion; sans le rôle PROFESSEUR → /acces-refuse.
export async function obtenirProfesseurCourant(): Promise<ProfesseurCourant> {
  const compte = await exigerRole("PROFESSEUR")
  const fiche = await prisma.professeur.findUnique({
    where: { compteId: compte.compteId },
    select: { professeurId: true },
  })
  return { compte, professeurId: fiche?.professeurId ?? null }
}

export type CoursDuProfesseur = {
  coursId: number
  nom: string
  jourSemaine: JourSemaine
  heureDebut: Date
  salle: string
  nbElevesConfirmes: number
}

export async function listerCoursDuProfesseur(
  professeurId: number,
): Promise<CoursDuProfesseur[]> {
  const cours = await prisma.cours.findMany({
    where: { professeurId },
    orderBy: [{ jourSemaine: "asc" }, { heureDebut: "asc" }],
    select: {
      coursId: true,
      nom: true,
      jourSemaine: true,
      heureDebut: true,
      salle: { select: { nom: true } },
      _count: { select: { inscriptions: { where: INSCRIPTION_CONFIRMEE } } },
    },
  })
  return cours.map((c) => ({
    coursId: c.coursId,
    nom: c.nom,
    jourSemaine: c.jourSemaine,
    heureDebut: c.heureDebut,
    salle: c.salle.nom,
    nbElevesConfirmes: c._count.inscriptions,
  }))
}

// Loi 25 (minimisation, à confirmer par le responsable conformité, #53) :
// le professeur ne reçoit que le prénom, le nom et l'âge de l'élève.
export type EleveDuCours = {
  eleveId: number
  prenom: string
  nom: string
  age: number
}

export type DetailCoursDuProfesseur = Omit<CoursDuProfesseur, "nbElevesConfirmes"> & {
  eleves: EleveDuCours[]
}

// null si le cours n'existe pas ou appartient à un autre professeur.
export async function lireCoursDuProfesseur(
  professeurId: number,
  coursId: number,
  aujourdhui = new Date(),
): Promise<DetailCoursDuProfesseur | null> {
  const cours = await prisma.cours.findFirst({
    where: { coursId, professeurId },
    select: {
      coursId: true,
      nom: true,
      jourSemaine: true,
      heureDebut: true,
      salle: { select: { nom: true } },
      inscriptions: {
        where: INSCRIPTION_CONFIRMEE,
        orderBy: [{ eleve: { prenom: "asc" } }, { eleve: { nom: "asc" } }],
        select: {
          eleve: {
            select: { eleveId: true, prenom: true, nom: true, dateNaissance: true },
          },
        },
      },
    },
  })
  if (!cours) return null

  return {
    coursId: cours.coursId,
    nom: cours.nom,
    jourSemaine: cours.jourSemaine,
    heureDebut: cours.heureDebut,
    salle: cours.salle.nom,
    // La date de naissance ne sert qu'au calcul de l'âge : elle n'est pas renvoyée.
    eleves: cours.inscriptions.map(({ eleve }) => ({
      eleveId: eleve.eleveId,
      prenom: eleve.prenom,
      nom: eleve.nom,
      age: calculerAge(eleve.dateNaissance, aujourdhui),
    })),
  }
}
