import { prisma } from "@/lib/db"
import {
  formaterDateSession,
  formaterHeureCourte,
  formaterJour,
  formaterSaison,
} from "@/lib/catalogue"
import { filtreInscriptionActive } from "@/lib/eleves.serveur"

export type EleveCoursGestion = {
  inscriptionId: number
  enfant: string
  // Admin seulement. null pour le professeur : il n'en a pas besoin pour donner
  // son cours (Loi 25, minimisation, #124).
  parent: string | null
}

export type CoursGestion = {
  coursId: number
  titre: string // « Ballet • Mercredi 19h00 • Local A2 »
  professeur: string
  periode: string // « Hiver • 2027 • Débute le 12 janvier 2027 »
  inscrits: number // admin : inscriptions actives (RM-01) · prof : élèves confirmés
  capacite: number
  eleves: EleveCoursGestion[]
}

// Cours de l'espace de gestion avec leurs élèves inscrits.
// Sans professeurId (admin) : tous les cours, inscriptions actives (RM-01, places occupées).
// Avec (prof, US-14 #53) : seulement les cours de ce professeur et ses élèves confirmés
// (payés), pas les réservations en attente de paiement.
// Le nom du compte parent n'est lu que pour l'admin : pour le professeur, il ne
// quitte jamais la base (le cacher dans la page ne suffirait pas, #124).
// L'appelant doit avoir vérifié le rôle (exigerAdmin / exigerRole) côté serveur.
export async function listerCoursGestion(professeurId?: number): Promise<CoursGestion[]> {
  const estAdmin = professeurId === undefined
  const filtreInscriptions = estAdmin
    ? filtreInscriptionActive(new Date())
    : { statut: "CONFIRMEE" as const }
  const cours = await prisma.cours.findMany({
    where: estAdmin ? {} : { professeurId },
    orderBy: [{ annee: "desc" }, { nom: "asc" }],
    select: {
      coursId: true,
      nom: true,
      jourSemaine: true,
      heureDebut: true,
      capacite: true,
      session: true,
      annee: true,
      dateDebutSession: true,
      salle: { select: { nom: true } },
      professeur: { select: { compte: { select: { prenom: true, nom: true } } } },
      inscriptions: {
        where: filtreInscriptions,
        orderBy: [{ eleve: { prenom: "asc" } }, { eleve: { nom: "asc" } }],
        select: {
          inscriptionId: true,
          eleve: {
            select: {
              prenom: true,
              nom: true,
              compte: estAdmin && { select: { prenom: true, nom: true } },
            },
          },
        },
      },
    },
  })

  return cours.map((c) => ({
    coursId: c.coursId,
    titre: [
      c.nom,
      `${formaterJour(c.jourSemaine)} ${formaterHeureCourte(c.heureDebut)}`,
      c.salle.nom,
    ].join(" • "),
    professeur: `${c.professeur.compte.prenom} ${c.professeur.compte.nom}`,
    periode: [
      formaterSaison(c.session),
      String(c.annee),
      `Débute le ${formaterDateSession(c.dateDebutSession)}`,
    ].join(" • "),
    inscrits: c.inscriptions.length,
    capacite: c.capacite,
    eleves: c.inscriptions.map((i) => ({
      inscriptionId: i.inscriptionId,
      enfant: `${i.eleve.prenom} ${i.eleve.nom}`,
      parent: i.eleve.compte ? `${i.eleve.compte.prenom} ${i.eleve.compte.nom}` : null,
    })),
  }))
}
