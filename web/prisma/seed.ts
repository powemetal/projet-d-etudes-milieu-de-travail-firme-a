import "dotenv/config"

import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../src/generated/prisma/client"

const prisma = new PrismaClient({ adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL
    })
})

// debut du seed - vidage de tables
async function main(){
    await prisma.$transaction([
        prisma.paiement.deleteMany(),
        prisma.inscriptionEleve.deleteMany(),
        prisma.commande.deleteMany(),
        prisma.cours.deleteMany(),
        prisma.eleve.deleteMany(),
        prisma.professeur.deleteMany(),
        prisma.salle.deleteMany(),
        prisma.compteUtilisateur.deleteMany(),
    ]);

    //UTILISATEURS
    const anne = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_anne",
            prenom: "Anne",
            nom: "Aubé",
            email: "anne@mail.com",
            telephone: "555-745-3549",
            roles: ["PARENT"],
        }
    });

    const boris = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_boris",
            prenom: "Boris",
            nom: "Bobinsky",
            email: "boris@mail.com",
            telephone: "555-745-2608",
            roles: ["PARENT"],
        }
    })

    const carl = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_carl",
            prenom: "Carl",
            nom: "Carmoni",
            email: "carl@mail.com",
            telephone: "555-745-3608",
            roles: ["PROFESSEUR"],
        }
    })

    const daphnee = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_daphnee",
            prenom: "Daphnée",
            nom: "Dalton",
            email: "daphnee@mail.com",
            telephone: "555-745-4326",
            roles: ["PROFESSEUR", "PARENT"],
        }
    })

    const patrick = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_patrick",
            prenom: "Patrick",
            nom: "Nguyen",
            email: "patrick@mail.com",
            telephone: "555-745-3383",
            roles: ["ADMIN"],
        }
    })

    // ELEVES
    const annabelle = await prisma.eleve.create({
        data: {
            compteId: anne.compteId,
            prenom: "Annabelle",
            nom: "Aubé",
            dateNaissance: new Date("2018-06-06"),
        }
    })

    const billy = await prisma.eleve.create({
        data: {
            compteId: boris.compteId,
            prenom: "Billy",
            nom: "Bobinsky",
            dateNaissance: new Date("2018-07-12"),
        }
    })

    const bobby = await prisma.eleve.create({
        data: {
            compteId: boris.compteId,
            prenom: "Bobby",
            nom: "Bobinsky",
            dateNaissance: new Date("2018-07-12"),
        }
    })

    const delphine = await prisma.eleve.create({
        data: {
            compteId: daphnee.compteId,
            prenom: "Delphine",
            nom: "Dalton",
            dateNaissance: new Date("2019-01-24"),
        }
    })

    //SALLES
    const grandeSalle = await prisma.salle.create({
        data: {
            nom: "Grande salle",
            capacite: 30,
        }
    })

    const localA2 = await prisma.salle.create({
        data: {
            nom: "Local A2",
            capacite: 12,
        }
    })

    const localA1 = await prisma.salle.create({
        data: {
            nom: "Local A1",
            capacite: 14,
        }
    })

    // PROFESSEURS
    const profHipHop = await prisma.professeur.create({
        data: {
            compteId: carl.compteId,
        }
    })

    const profBallet = await prisma.professeur.create({
        data: {
            compteId: daphnee.compteId,
        }
    })

    // COURS
    const coursHipHop = await prisma.cours.create({
        data: {
            salleId: grandeSalle.salleId,
            professeurId: profHipHop.professeurId,
            nom: "Hip-Hop débutant",
            discipline: "Hip-Hop",
            description: "Cours de Hip-Hop moderne pour petits et grands, tous les niveaux sont les bienvenues.",
            image: "",
            jourSemaine: "JEUDI",
            heureDebut: new Date("1970-01-01T18:30:00Z"), //date bidon, seule l'heure sera conservée dans postgres
            dureeMinutes: 55,
            nombreCours: 12,
            capacite: 24,
            prixSession: 8500,
            session: "HIVER",
            annee: 2027,
        }
    })

    const coursBallet = await prisma.cours.create({
        data: {
            salleId: localA2.salleId,
            professeurId: profBallet.professeurId,
            nom: "Ballet enfant",
            discipline: "Ballet",
            description: "Cours d'introduction au ballet pour les enfants de 6 à 10 ans",
            image: "https://i.pinimg.com/originals/ac/e0/c4/ace0c4ce9580ccf28852bbc264321d39.jpg",
            jourSemaine: "MARDI",
            heureDebut: new Date("1970-01-01T19:00:00Z"), //date bidon, seule l'heure sera conservée dans postgres
            dureeMinutes: 55,
            nombreCours: 14,
            capacite: 8,
            prixSession: 12000,
            session: "HIVER",
            annee: 2027,
        }
    })

    //COMMANDES
    //Anne inscrit Annabelle au cours de ballet
    const commandeAnne = await prisma.commande.create({
        data: {
            compteId: anne.compteId,
            montantTotal: coursBallet.prixSession,
            montantRabais: 0,
            modePaiement: "VERSEMENTS_MENSUELS",
            statut: "PAYEE",
        }
    })

    //Boris inscrit Billy et Bobby au hip-hop
    const commandeBoris = await prisma.commande.create({
        data: {
            compteId: boris.compteId,
            montantTotal: 2 * coursHipHop.prixSession,
            montantRabais: 2 * coursHipHop.prixSession * 10 / 100, // 2 inscrits: 10 % de rabais sur les deux inscriptions
            modePaiement: "UNIQUE",
            statut: "PAYEE",
        }
    })

    //Daphnee inscrit Delphine au ballet et au hip-hop
    const commandeDaphnee = await prisma.commande.create({
        data: {
            compteId: daphnee.compteId,
            montantTotal: coursHipHop.prixSession + coursBallet.prixSession,
            montantRabais: 0,
            modePaiement: "UNIQUE",
            statut: "PANIER",
        }
    })

    //INSCRIPTIONS D'ELEVES
    const inscriptionAnnabelle = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeAnne.commandeId,
            eleveId: annabelle.eleveId,
            coursId: coursBallet.coursId,
            prixInscription: coursBallet.prixSession,
            statut: "CONFIRMEE",
        }
    })

    const inscriptionBilly = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeBoris.commandeId,
            eleveId: billy.eleveId,
            coursId: coursHipHop.coursId,
            prixInscription: coursHipHop.prixSession * 90 / 100,
            statut: "CONFIRMEE",
        }
    })

    const inscriptionBobby = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeBoris.commandeId,
            eleveId: bobby.eleveId,
            coursId: coursHipHop.coursId,
            prixInscription: coursHipHop.prixSession * 90 / 100,
            statut: "CONFIRMEE",
        }
    })

    const inscriptionDelphineBallet = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeDaphnee.commandeId,
            eleveId: delphine.eleveId,
            coursId: coursBallet.coursId,
            prixInscription: coursBallet.prixSession,
        }
    })

    const inscriptionDelphineHipHop = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeDaphnee.commandeId,
            eleveId: delphine.eleveId,
            coursId: coursHipHop.coursId,
            prixInscription: coursHipHop.prixSession,
        }
    })

    //PAIEMENTS
    const PaiementAnne = await prisma.paiement.create({
        data: {
            commandeId: commandeAnne.commandeId,
            montant: commandeAnne.montantTotal - commandeAnne.montantRabais,
            dateEcheance: new Date("2026-11-13"),
            datePaiement: new Date("2026-11-13"),
            statut: "PAYE",
            referencePaiement: "local_ref_paiement_anne"
        }
    })

    const PaiementBoris = await prisma.paiement.create({
        data: {
            commandeId: commandeBoris.commandeId,
            montant: commandeBoris.montantTotal - commandeBoris.montantRabais,
            dateEcheance: new Date("2026-10-31"),
            datePaiement: new Date("2026-10-31"),
            statut: "PAYE",
            referencePaiement: "local_ref_paiement_boris_ok"
        }
    })

    const PaiementBorisAnnule = await prisma.paiement.create({
        data: {
            commandeId: commandeBoris.commandeId,
            montant: commandeBoris.montantTotal - commandeBoris.montantRabais,
            dateEcheance: new Date("2026-10-30"),
            datePaiement: new Date("2026-10-30"),
            statut: "ECHOUE",
            referencePaiement: "local_ref_paiement_boris_annule"
        }
    })

    const PaiementDaphnee = await prisma.paiement.create({
        data: {
            commandeId: commandeDaphnee.commandeId,
            montant: commandeDaphnee.montantTotal - commandeDaphnee.montantRabais,
            dateEcheance: new Date("2026-11-13"),
            statut: "EN_ATTENTE",
            referencePaiement: "local_ref_paiement_daphnee"
        }
    })

}

main()
    .catch((erreur) => {
        console.error(erreur);
        process.exit(1)
    })
    .finally(() => prisma.$disconnect());