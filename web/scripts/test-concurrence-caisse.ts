// Test de concurrence du passage à la caisse (US-04, #65, cahier § 4.2 critère 2).
// À lancer sur une base de TEST seulement, depuis web/ :
//   npx tsx scripts/test-concurrence-caisse.ts
// Crée ses propres données (préfixe « test-concurrence »), puis les supprime.
import "dotenv/config"
import { prisma } from "@/lib/db"
import {
  MESSAGE_COURS_COMPLET,
  MESSAGE_DERNIERE_PLACE,
  ajouterInscriptionAuPanier,
  annulerCommandesExpirees,
  reserverCommande,
} from "@/lib/panier.serveur"
import { placesRestantes } from "@/lib/places.serveur"

const ITERATIONS = 5
const suffixe = `${Date.now()}`
let compteurComptes = 0

function verifier(condition: boolean, message: string): void {
  if (!condition) throw new Error(`ÉCHEC : ${message}`)
  console.log(`  ✓ ${message}`)
}

async function creerParent() {
  compteurComptes += 1
  const id = `test-concurrence-${suffixe}-${compteurComptes}`
  const compte = await prisma.compteUtilisateur.create({
    data: { clerkId: id, prenom: "Test", nom: "Concurrence", email: `${id}@exemple.test` },
  })
  const eleve = await prisma.eleve.create({
    data: {
      compteId: compte.compteId,
      prenom: "Élève",
      nom: `Test ${compteurComptes}`,
      dateNaissance: new Date("2016-01-01"),
      consentementLe: new Date(),
    },
  })
  return { compteId: compte.compteId, eleveId: eleve.eleveId }
}

async function creerCours(professeurId: number, salleId: number, iteration: number) {
  return prisma.cours.create({
    data: {
      salleId,
      professeurId,
      nom: `test-concurrence ${suffixe} #${iteration}`,
      discipline: "Test",
      description: "Cours créé par le test de concurrence",
      image: "",
      jourSemaine: "LUNDI",
      heureDebut: new Date("1970-01-01T17:00:00Z"),
      dureeMinutes: 60,
      nombreCours: 10,
      capacite: 1, // Une seule place.
      prixSessionCents: 30000,
      session: "HIVER",
      dateDebutSession: new Date("2027-01-11"),
      annee: 2027,
    },
  })
}

async function messageErreur(promesse: Promise<unknown>): Promise<string | null> {
  try {
    await promesse
    return null
  } catch (erreur) {
    return erreur instanceof Error ? erreur.message : String(erreur)
  }
}

async function main() {
  const comptesProf = await creerParent()
  const professeur = await prisma.professeur.create({ data: { compteId: comptesProf.compteId } })
  const salle = await prisma.salle.create({ data: { nom: `test-concurrence ${suffixe}`, capacite: 10 } })

  try {
    for (let n = 1; n <= ITERATIONS; n++) {
      console.log(`Itération ${n}/${ITERATIONS}`)
      const cours = await creerCours(professeur.professeurId, salle.salleId, n)
      const a = await creerParent()
      const b = await creerParent()
      const c = await creerParent()

      // Critère 1 : l'ajout au panier ne réserve pas la place.
      await ajouterInscriptionAuPanier(a.compteId, a.eleveId, cours.coursId)
      await ajouterInscriptionAuPanier(b.compteId, b.eleveId, cours.coursId)
      verifier((await placesRestantes(cours.coursId)) === 1, "les deux paniers ne réservent aucune place")

      // Critère 2 : deux passages à la caisse simultanés sur la dernière place.
      const resultats = await Promise.all([
        messageErreur(reserverCommande(a.compteId)),
        messageErreur(reserverCommande(b.compteId)),
      ])
      const reussites = resultats.filter((r) => r === null).length
      verifier(reussites === 1, "une seule commande obtient la place")
      verifier(
        resultats.includes(MESSAGE_DERNIERE_PLACE),
        `l'autre reçoit « ${MESSAGE_DERNIERE_PLACE} »`,
      )
      verifier((await placesRestantes(cours.coursId)) === 0, "le cours est maintenant complet")

      const gagnant = resultats[0] === null ? a : b
      const commande = await prisma.commande.findFirstOrThrow({
        where: { compteId: gagnant.compteId, statut: "EN_ATTENTE_PAIEMENT" },
        include: { inscriptions: true },
      })
      const dureeMin = (commande.expireLe.getTime() - Date.now()) / 60000
      verifier(dureeMin > 29 && dureeMin <= 30, "la réservation expire dans 30 minutes (RM-02)")
      verifier(
        commande.totalCents === 30000 + 1500 + 2993 &&
          commande.inscriptions[0].prixInscriptionCents === 30000 &&
          commande.inscriptions[0].nomCoursSnapshot === cours.nom,
        "montants et snapshot figés (RM-08, RM-11)",
      )

      // Ajout refusé quand le cours est complet.
      verifier(
        (await messageErreur(ajouterInscriptionAuPanier(c.compteId, c.eleveId, cours.coursId))) ===
          MESSAGE_COURS_COMPLET,
        `ajout refusé avec « ${MESSAGE_COURS_COMPLET} »`,
      )

      // Critère 4 : après 30 minutes, la place est libérée.
      await prisma.commande.update({
        where: { commandeId: commande.commandeId },
        data: { expireLe: new Date(Date.now() - 1000) },
      })
      await annulerCommandesExpirees()
      const expiree = await prisma.commande.findUniqueOrThrow({
        where: { commandeId: commande.commandeId },
        include: { inscriptions: true },
      })
      verifier(
        expiree.statut === "ANNULEE" && expiree.inscriptions.every((i) => i.statut === "ANNULEE"),
        "la commande expirée et ses inscriptions passent à ANNULEE",
      )
      verifier((await placesRestantes(cours.coursId)) === 1, "la place est de nouveau disponible")
    }
    console.log("\nTous les tests de concurrence ont réussi.")
  } finally {
    // Nettoyage des données de test uniquement (préfixe test-concurrence).
    const comptes = { clerkId: { startsWith: `test-concurrence-${suffixe}-` } }
    await prisma.inscriptionEleve.deleteMany({ where: { eleve: { compte: comptes } } })
    await prisma.commande.deleteMany({ where: { compte: comptes } })
    await prisma.eleve.deleteMany({ where: { compte: comptes } })
    await prisma.cours.deleteMany({ where: { salleId: salle.salleId } })
    await prisma.professeur.deleteMany({ where: { professeurId: professeur.professeurId } })
    await prisma.salle.deleteMany({ where: { salleId: salle.salleId } })
    await prisma.compteUtilisateur.deleteMany({ where: comptes })
    await prisma.$disconnect()
  }
}

main().catch((erreur) => {
  console.error(erreur)
  process.exitCode = 1
})
