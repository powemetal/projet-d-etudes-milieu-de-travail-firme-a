import { prisma } from "@/lib/db"
import { Prisma } from "@/generated/prisma/client"
import type { ModePaiement } from "@/generated/prisma/enums"
import { estAdulte } from "@/lib/age"
import { calculerFacture, type Facture } from "@/lib/facture"
import { placesRestantes, placesRestantesPourCours } from "@/lib/places.serveur"
import { schemaModePaiementPourCommande } from "@/lib/validation/panier"

// Messages affichés au parent (cahier § 4.2, critères 1 et 2).
export const MESSAGE_COURS_COMPLET = "Ce cours est complet"
export const MESSAGE_DERNIERE_PLACE = "Dernière place tout juste réservée"
export const MESSAGE_DEJA_DANS_PANIER = "Cet élève est déjà dans le panier pour ce cours."
export const MESSAGE_DEJA_INSCRIT = "Cet élève est déjà inscrit à ce cours."
export const MESSAGE_ELEVE_INTROUVABLE = "Élève introuvable."
export const MESSAGE_COURS_INTROUVABLE = "Ce cours n'existe pas."
export const MESSAGE_PANIER_VIDE = "Votre panier est vide."
export const MESSAGE_ARTICLE_INTROUVABLE = "Cet article n'est plus dans votre panier."

// RM-02 : durée de réservation des places après le passage à la caisse.
export const DUREE_RESERVATION_MS = 30 * 60 * 1000

// Erreur métier : le message est destiné au parent. Lancée dans une
// transaction, elle l'annule.
export class ErreurPanier extends Error {}

type Tx = Prisma.TransactionClient

// RM-02 : passe à ANNULEE les commandes EN_ATTENTE_PAIEMENT expirées et leurs
// inscriptions. Les places sont déjà libérées dans le calcul (expireLe); ceci
// met les statuts à jour. Appelé avant chaque lecture ou écriture du panier.
export async function annulerCommandesExpirees(maintenant = new Date()): Promise<void> {
  const expirees = { statut: "EN_ATTENTE_PAIEMENT", expireLe: { lte: maintenant } } as const
  await prisma.$transaction([
    prisma.inscriptionEleve.updateMany({
      where: { statut: "EN_ATTENTE_PAIEMENT", commande: expirees },
      data: { statut: "ANNULEE" },
    }),
    prisma.commande.updateMany({ where: expirees, data: { statut: "ANNULEE" } }),
  ])
}

// Sérialise les opérations panier/caisse d'un même compte.
async function verrouillerCompte(tx: Tx, compteId: number): Promise<void> {
  await tx.$queryRaw`SELECT 1 FROM "CompteUtilisateur" WHERE "compteId" = ${compteId} FOR UPDATE`
}

// Verrouille les cours (ordre croissant pour éviter les interblocages) : deux
// passages à la caisse sur un même cours s'exécutent l'un après l'autre (RM-01).
async function verrouillerCours(tx: Tx, coursIds: number[]): Promise<void> {
  if (coursIds.length === 0) return
  await tx.$queryRaw`SELECT 1 FROM "Cours" WHERE "coursId" IN (${Prisma.join(coursIds)}) ORDER BY "coursId" FOR UPDATE`
}

function trouverPanier(tx: Tx, compteId: number) {
  return tx.commande.findFirst({
    where: { compteId, statut: "PANIER" },
    orderBy: { commandeId: "asc" },
    select: { commandeId: true },
  })
}

async function trouverOuCreerPanier(tx: Tx, compteId: number): Promise<number> {
  const existant = await trouverPanier(tx, compteId)
  if (existant) return existant.commandeId

  // Les montants sont calculés au passage à la caisse; expireLe ne sert qu'à
  // partir du statut EN_ATTENTE_PAIEMENT.
  const maintenant = new Date()
  const cree = await tx.commande.create({
    data: {
      compteId,
      numero: `TMP-${crypto.randomUUID()}`,
      sousTotalCents: 0,
      totalCents: 0,
      statut: "PANIER",
      expireLe: maintenant,
    },
    select: { commandeId: true },
  })
  // Même format que les données de test : CMD-AAAA-NNNN.
  await tx.commande.update({
    where: { commandeId: cree.commandeId },
    data: {
      numero: `CMD-${maintenant.getFullYear()}-${String(cree.commandeId).padStart(4, "0")}`,
    },
  })
  return cree.commandeId
}

// Une inscription active de cet élève à ce cours, hors de la commande donnée.
function inscriptionActive(tx: Tx, eleveId: number, coursId: number, saufCommandeId: number) {
  return tx.inscriptionEleve.findFirst({
    where: {
      eleveId,
      coursId,
      commandeId: { not: saufCommandeId },
      OR: [
        { statut: "CONFIRMEE" },
        {
          statut: "EN_ATTENTE_PAIEMENT",
          commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: { gt: new Date() } },
        },
      ],
    },
    select: { inscriptionId: true },
  })
}

function estViolationUnicite(erreur: unknown): boolean {
  return erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === "P2002"
}

// Ajoute l'inscription d'un élève du compte à un cours dans la commande PANIER
// (créée au besoin). L'ajout ne réserve pas de place : la réservation se fait
// au passage à la caisse (reserverCommande).
export async function ajouterInscriptionAuPanier(
  compteId: number,
  eleveId: number,
  coursId: number,
): Promise<void> {
  await annulerCommandesExpirees()
  try {
    await prisma.$transaction(async (tx) => {
      await verrouillerCompte(tx, compteId)

      const eleve = await tx.eleve.findFirst({
        where: { eleveId, compteId },
        select: { eleveId: true },
      })
      if (!eleve) throw new ErreurPanier(MESSAGE_ELEVE_INTROUVABLE)

      const cours = await tx.cours.findUnique({
        where: { coursId },
        select: { nom: true, prixSessionCents: true },
      })
      if (!cours) throw new ErreurPanier(MESSAGE_COURS_INTROUVABLE)

      const commandeId = await trouverOuCreerPanier(tx, compteId)

      const doublon = await tx.inscriptionEleve.findUnique({
        where: { commandeId_eleveId_coursId: { commandeId, eleveId, coursId } },
        select: { inscriptionId: true },
      })
      if (doublon) throw new ErreurPanier(MESSAGE_DEJA_DANS_PANIER)
      if (await inscriptionActive(tx, eleveId, coursId, commandeId)) {
        throw new ErreurPanier(MESSAGE_DEJA_INSCRIT)
      }

      // Les autres élèves déjà dans le panier pour ce cours compteront aussi à la caisse.
      const restantes = (await placesRestantes(coursId, tx)) ?? 0
      const dejaDansPanier = await tx.inscriptionEleve.count({ where: { commandeId, coursId } })
      if (restantes - dejaDansPanier <= 0) throw new ErreurPanier(MESSAGE_COURS_COMPLET)

      // Valeurs provisoires : elles sont figées de nouveau à la caisse (RM-08).
      await tx.inscriptionEleve.create({
        data: {
          commandeId,
          eleveId,
          coursId,
          prixInscriptionCents: cours.prixSessionCents,
          nomCoursSnapshot: cours.nom,
        },
      })
    })
  } catch (erreur) {
    if (estViolationUnicite(erreur)) throw new ErreurPanier(MESSAGE_DEJA_DANS_PANIER)
    throw erreur
  }
}

// Retire un article du panier du compte. Refuse tout article d'un autre compte
// ou d'une commande déjà passée à la caisse.
export async function retirerInscriptionDuPanier(
  compteId: number,
  inscriptionId: number,
): Promise<void> {
  const { count } = await prisma.inscriptionEleve.deleteMany({
    where: { inscriptionId, commande: { compteId, statut: "PANIER" } },
  })
  if (count === 0) throw new ErreurPanier(MESSAGE_ARTICLE_INTROUVABLE)
}

// Retire tous les articles du panier du compte (#153). Ne touche jamais une
// commande déjà passée à la caisse. Sans effet si le panier est déjà vide.
export async function viderPanierDuCompte(compteId: number): Promise<void> {
  await prisma.inscriptionEleve.deleteMany({
    where: { commande: { compteId, statut: "PANIER" } },
  })
}

// Nombre d'articles dans le panier du compte (compteur de l'entête, #64).
export async function compterArticlesPanier(compteId: number): Promise<number> {
  return prisma.inscriptionEleve.count({
    where: { commande: { compteId, statut: "PANIER" } },
  })
}

// Paires (élève, cours) du panier du compte, pour le bouton « Déjà ajouté »
// du catalogue (#153).
export async function listerArticlesPanierCompte(
  compteId: number,
): Promise<{ eleveId: number; coursId: number }[]> {
  return prisma.inscriptionEleve.findMany({
    where: { commande: { compteId, statut: "PANIER" } },
    select: { eleveId: true, coursId: true },
  })
}

export type ArticlePanier = {
  inscriptionId: number
  eleveId: number
  eleve: { prenom: string; nom: string }
  coursId: number
  nomCours: string
  jourSemaine: string
  heureDebut: Date
  prixCents: number
}

export type Panier = {
  commandeId: number
  articles: ArticlePanier[]
  facture: Facture
}

// Contenu du panier du compte avec les prix actuels des cours et l'aperçu de la
// facture (calcul serveur, RM-09). null si le compte n'a pas de panier.
export async function lirePanier(compteId: number): Promise<Panier | null> {
  await annulerCommandesExpirees()
  const commande = await prisma.commande.findFirst({
    where: { compteId, statut: "PANIER" },
    orderBy: { commandeId: "asc" },
    select: {
      commandeId: true,
      inscriptions: {
        orderBy: { inscriptionId: "asc" },
        select: {
          inscriptionId: true,
          eleveId: true,
          coursId: true,
          eleve: { select: { prenom: true, nom: true, estTitulaire: true, dateNaissance: true } },
          cours: {
            select: { nom: true, jourSemaine: true, heureDebut: true, prixSessionCents: true },
          },
        },
      },
    },
  })
  if (!commande) return null

  const articles = commande.inscriptions.map((i) => ({
    inscriptionId: i.inscriptionId,
    eleveId: i.eleveId,
    // Loi 25 : seuls le prénom et le nom partent vers le navigateur.
    eleve: { prenom: i.eleve.prenom, nom: i.eleve.nom },
    coursId: i.coursId,
    nomCours: i.cours.nom,
    jourSemaine: i.cours.jourSemaine,
    heureDebut: i.cours.heureDebut,
    prixCents: i.cours.prixSessionCents,
  }))
  return {
    commandeId: commande.commandeId,
    articles,
    facture: calculerFacture(
      commande.inscriptions.map((i) => ({
        eleveId: i.eleveId,
        prixCents: i.cours.prixSessionCents,
        estTitulaire: i.eleve.estTitulaire,
        estAdulte: estAdulte(i.eleve.dateNaissance),
      })),
    ),
  }
}

export type CommandeReservee = {
  commandeId: number
  totalCents: number
  expireLe: Date
}

// Passage à la caisse (US-04, #65). Dans une transaction : verrouille les cours,
// revérifie les places (RM-01), fige les prix et le snapshot (RM-08), calcule
// la facture (RM-03, RM-11) et passe la commande à EN_ATTENTE_PAIEMENT pour
// 30 minutes (RM-02), avec le mode de paiement choisi (RM-04). À appeler avant
// de créer la session Stripe.
// Lance ErreurPanier(MESSAGE_DERNIERE_PLACE) si un cours est devenu complet.
export async function reserverCommande(
  compteId: number,
  modePaiement: ModePaiement = "UNIQUE",
): Promise<CommandeReservee> {
  await annulerCommandesExpirees()
  return prisma.$transaction(async (tx) => {
    await verrouillerCompte(tx, compteId)

    const panier = await trouverPanier(tx, compteId)
    const inscriptions = panier
      ? await tx.inscriptionEleve.findMany({
          where: { commandeId: panier.commandeId },
          orderBy: { inscriptionId: "asc" },
          select: {
            inscriptionId: true,
            eleveId: true,
            coursId: true,
            eleve: { select: { estTitulaire: true, dateNaissance: true } },
            cours: { select: { nom: true, prixSessionCents: true } },
          },
        })
      : []
    if (!panier || inscriptions.length === 0) throw new ErreurPanier(MESSAGE_PANIER_VIDE)

    const coursIds = [...new Set(inscriptions.map((i) => i.coursId))].sort((a, b) => a - b)
    await verrouillerCours(tx, coursIds)

    for (const i of inscriptions) {
      if (await inscriptionActive(tx, i.eleveId, i.coursId, panier.commandeId)) {
        throw new ErreurPanier(MESSAGE_DEJA_INSCRIT)
      }
    }

    // Relu après le verrou : tient compte des réservations qui viennent d'être validées.
    const places = await placesRestantesPourCours(coursIds, tx)
    for (const coursId of coursIds) {
      const demandees = inscriptions.filter((i) => i.coursId === coursId).length
      if ((places.get(coursId) ?? 0) < demandees) {
        throw new ErreurPanier(MESSAGE_DERNIERE_PLACE)
      }
    }

    // RM-08 / RM-09 : prix relus en base et figés dans chaque inscription.
    const facture = calculerFacture(
      inscriptions.map((i) => ({
        eleveId: i.eleveId,
        prixCents: i.cours.prixSessionCents,
        estTitulaire: i.eleve.estTitulaire,
        // RM-09 : âge calculé côté serveur, à la date de la réservation.
        estAdulte: estAdulte(i.eleve.dateNaissance),
      })),
    )
    // RM-04 : versements refusés sous le seuil, même si le navigateur les demande.
    const mode = schemaModePaiementPourCommande(facture.sousTotalCents, facture.rabaisCents).safeParse(
      modePaiement,
    )
    if (!mode.success) throw new ErreurPanier(mode.error.issues[0].message)

    for (const [index, i] of inscriptions.entries()) {
      const ligne = facture.lignes[index]
      await tx.inscriptionEleve.update({
        where: { inscriptionId: i.inscriptionId },
        data: {
          nomCoursSnapshot: i.cours.nom,
          prixInscriptionCents: ligne.prixCents,
          rabaisCents: ligne.rabaisCents,
          tpsCents: ligne.tpsCents,
          tvqCents: ligne.tvqCents,
          statut: "EN_ATTENTE_PAIEMENT",
        },
      })
    }

    const expireLe = new Date(Date.now() + DUREE_RESERVATION_MS)
    await tx.commande.update({
      where: { commandeId: panier.commandeId },
      data: {
        statut: "EN_ATTENTE_PAIEMENT",
        modePaiement: mode.data,
        sousTotalCents: facture.sousTotalCents,
        rabaisCents: facture.rabaisCents,
        tpsCents: facture.tpsCents,
        tvqCents: facture.tvqCents,
        totalCents: facture.totalCents,
        expireLe,
      },
    })
    return { commandeId: panier.commandeId, totalCents: facture.totalCents, expireLe }
  })
}
