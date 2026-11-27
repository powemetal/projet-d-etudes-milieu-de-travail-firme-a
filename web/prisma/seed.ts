import "dotenv/config"

import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../src/generated/prisma/client"
import { calculerFacture } from "../src/lib/facture"

const prisma = new PrismaClient({ adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL
    })
})

// debut du seed - vidage de tables
async function main(){
    await prisma.$transaction([
        prisma.evenementWebhook.deleteMany(),
        prisma.demandeRemboursement.deleteMany(),
        prisma.paiement.deleteMany(),
        prisma.inscriptionEleve.deleteMany(),
        prisma.commande.deleteMany(),
        prisma.cours.deleteMany(),
        prisma.eleve.deleteMany(),
        prisma.professeur.deleteMany(),
        prisma.salle.deleteMany(),
        prisma.compteUtilisateurRole.deleteMany(),
        prisma.compteUtilisateur.deleteMany(),
        prisma.role.deleteMany(),
    ]);

    //ROLES DES COMPTES UTILISATEURS
    await prisma.role.createMany({
        data: [{nom: "PARENT"}, {nom: "PROFESSEUR"}, {nom: "ADMIN"}],
    });

    //UTILISATEURS
    const anne = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_anne",
            prenom: "Anne",
            nom: "Aubé",
            email: "anne@mail.com",
            telephone: "555-745-3549",
            roles: {
                create: [{role: {connect: {nom: "PARENT"}}}],
            },
        }
    });

    const boris = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_boris",
            prenom: "Boris",
            nom: "Bobinsky",
            email: "boris@mail.com",
            telephone: "555-745-2608",
            roles: {
                create: [{role: {connect: {nom: "PARENT"}}}],
            },
        }
    })

    const carl = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_carl",
            prenom: "Carl",
            nom: "Carmoni",
            email: "carl@mail.com",
            telephone: "555-745-3608",
            roles: {
                create: [{role: {connect: {nom: "PROFESSEUR"}}}],
            },
        }
    })

    const daphnee = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_daphnee",
            prenom: "Daphnée",
            nom: "Dalton",
            email: "daphnee@mail.com",
            telephone: "555-745-4326",
            roles: {
                create: [{role: {connect: {nom: "PARENT"}}}, {role: {connect: {nom: "PROFESSEUR"}}}],
            },
        }
    })

    const patrick = await prisma.compteUtilisateur.create({
        data: {
            clerkId: "user_local_patrick",
            prenom: "Patrick",
            nom: "Nguyen",
            email: "patrick@mail.com",
            telephone: "555-745-3383",
            roles: {
                create: [{role: {connect: {nom: "ADMIN"}}}],
            },
        }
    })

    // ELEVES
    const annabelle = await prisma.eleve.create({
        data: {
            compteId: anne.compteId,
            prenom: "Annabelle",
            nom: "Aubé",
            dateNaissance: new Date("2018-06-06"),
            consentementLe: new Date(),
        }
    })

    const billy = await prisma.eleve.create({
        data: {
            compteId: boris.compteId,
            prenom: "Billy",
            nom: "Bobinsky",
            dateNaissance: new Date("2018-07-12"),
            consentementLe: new Date(),
        }
    })

    const bobby = await prisma.eleve.create({
        data: {
            compteId: boris.compteId,
            prenom: "Bobby",
            nom: "Bobinsky",
            dateNaissance: new Date("2018-07-12"),
            consentementLe: new Date(),
        }
    })

    const delphine = await prisma.eleve.create({
        data: {
            compteId: daphnee.compteId,
            prenom: "Delphine",
            nom: "Dalton",
            dateNaissance: new Date("2019-01-24"),
            consentementLe: new Date(),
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
            image: "https://i.postimg.cc/qRY01035/card-hip-hop.webp",
            jourSemaine: "JEUDI",
            heureDebut: new Date("1970-01-01T18:30:00Z"), //date bidon, seule l'heure sera conservée dans postgres
            dureeMinutes: 55,
            nombreCours: 12,
            capacite: 24,
            prixSessionCents: 8500,
            session: "HIVER",
            annee: 2027,
            dateDebutSession: new Date("2027-01-14"),
        }
    })

    const coursBallet = await prisma.cours.create({
        data: {
            salleId: localA2.salleId,
            professeurId: profBallet.professeurId,
            nom: "Ballet enfant",
            discipline: "Ballet",
            description: "Cours d'introduction au ballet pour les enfants de 6 à 10 ans",
            image: "https://i.postimg.cc/XJh3s3CH/card-ballet.jpg",
            jourSemaine: "MERCREDI",
            heureDebut: new Date("1970-01-01T19:00:00Z"), //date bidon, seule l'heure sera conservée dans postgres
            dureeMinutes: 55,
            nombreCours: 14,
            capacite: 8,
            prixSessionCents: 12000,
            session: "HIVER",
            annee: 2027,
            dateDebutSession: new Date("2027-01-12"),
        }
    })

    // Démo 1 : cours complet. Sa capacité (4) est entièrement prise par les
    // inscriptions CONFIRMEE des 4 élèves du seed (voir COMMANDES JAZZ plus bas).
    const coursJazz = await prisma.cours.create({
        data: {
            salleId: localA1.salleId,
            professeurId: profBallet.professeurId,
            nom: "Jazz",
            discipline: "Jazz",
            description: "Cours de jazz en petit groupe : technique, rythme et chorégraphies sur des musiques entraînantes.",
            image: "https://i.postimg.cc/fLFZ8Z9P/card-jazz.jpg",
            jourSemaine: "MARDI",
            heureDebut: new Date("1970-01-01T18:30:00Z"), //date bidon, seule l'heure sera conservée dans postgres
            dureeMinutes: 55,
            nombreCours: 12,
            capacite: 4,
            prixSessionCents: 9600,
            session: "HIVER",
            annee: 2027,
            dateDebutSession: new Date("2027-01-12"),
        }
    })

    //COMMANDES
    //Anne inscrit Annabelle au cours de ballet
    const commandeAnne = await prisma.commande.create({
        data: {
            compteId: anne.compteId,
            numero: "CMD-2026-0001",
            sousTotalCents: 12000,
            rabaisCents: 0,
            tpsCents: 600,
            tvqCents: 1197,
            totalCents: 13797,
            modePaiement: "VERSEMENTS_MENSUELS",
            statut: "EN_COURS_VERSEMENTS",
            stripeCheckoutSessionId: "cs_local_anne",
            stripeSubscriptionId: "sub_local_anne",
            finPeriodeCourante: new Date("2027-01-13"),
            expireLe: new Date("2026-11-13"),
        }
    })

    //Boris inscrit Billy et Bobby au hip-hop
    const commandeBoris = await prisma.commande.create({
        data: {
            compteId: boris.compteId,
            numero: "CMD-2026-0002",
            sousTotalCents: 17000,
            rabaisCents: 1700, // 2 inscrits: 10 % de rabais sur les deux inscriptions
            tpsCents: 765,
            tvqCents: 1526,
            totalCents: 17591,
            modePaiement: "UNIQUE",
            statut: "PAYEE",
            stripeCheckoutSessionId: "cs_local_boris",
            expireLe: new Date("2026-10-31"),
        }
    })

    //Daphnee inscrit Delphine au ballet et au hip-hop
    const commandeDaphnee = await prisma.commande.create({
        data: {
            compteId: daphnee.compteId,
            numero: "CMD-2026-0003",
            sousTotalCents: 20500,
            rabaisCents: 0,
            tpsCents: 1025,
            tvqCents: 2045,
            totalCents: 23570,
            modePaiement: "UNIQUE",
            statut: "PANIER",
            expireLe: new Date("2026-12-31"),
        }
    })

    //INSCRIPTIONS D'ELEVES
    const inscriptionAnnabelle = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeAnne.commandeId,
            eleveId: annabelle.eleveId,
            coursId: coursBallet.coursId,
            prixInscriptionCents: coursBallet.prixSessionCents,
            nomCoursSnapshot: coursBallet.nom,
            tpsCents: 600,
            tvqCents: 1197,
            statut: "CONFIRMEE",
        }
    })

    const inscriptionBilly = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeBoris.commandeId,
            eleveId: billy.eleveId,
            coursId: coursHipHop.coursId,
            prixInscriptionCents: coursHipHop.prixSessionCents * 90 / 100,
            nomCoursSnapshot: coursHipHop.nom,
            rabaisCents: 850,
            tpsCents: 383,
            tvqCents: 763,
            statut: "CONFIRMEE",
        }
    })

    const inscriptionBobby = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeBoris.commandeId,
            eleveId: bobby.eleveId,
            coursId: coursHipHop.coursId,
            prixInscriptionCents: coursHipHop.prixSessionCents * 90 / 100,
            nomCoursSnapshot: coursHipHop.nom,
            rabaisCents: 850,
            tpsCents: 382,
            tvqCents: 763,
            statut: "CONFIRMEE",
        }
    })

    const inscriptionDelphineBallet = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeDaphnee.commandeId,
            eleveId: delphine.eleveId,
            coursId: coursBallet.coursId,
            prixInscriptionCents: coursBallet.prixSessionCents,
            nomCoursSnapshot: coursBallet.nom,
            tpsCents: 600,
            tvqCents: 1197,
        }
    })

    const inscriptionDelphineHipHop = await prisma.inscriptionEleve.create({
        data: {
            commandeId: commandeDaphnee.commandeId,
            eleveId: delphine.eleveId,
            coursId: coursHipHop.coursId,
            prixInscriptionCents: coursHipHop.prixSessionCents,
            nomCoursSnapshot: coursHipHop.nom,
            tpsCents: 425,
            tvqCents: 848,
        }
    })

    //PAIEMENTS
    const PaiementAnne = await prisma.paiement.create({
        data: {
            commandeId: commandeAnne.commandeId,
            montantCents: commandeAnne.totalCents / 3,
            dateEcheance: new Date("2026-11-13"),
            datePaiement: new Date("2026-11-13"),
            statut: "PAYE",
            stripePaymentIntentId: "pi_local_anne",
            stripeInvoiceId: "in_local_anne"
        }
    })

    const PaiementBoris = await prisma.paiement.create({
        data: {
            commandeId: commandeBoris.commandeId,
            montantCents: commandeBoris.totalCents,
            dateEcheance: new Date("2026-10-31"),
            datePaiement: new Date("2026-10-31"),
            statut: "PAYE",
            stripePaymentIntentId: "pi_local_boris_ok"
        }
    })

    const PaiementBorisAnnule = await prisma.paiement.create({
        data: {
            commandeId: commandeBoris.commandeId,
            montantCents: commandeBoris.totalCents,
            dateEcheance: new Date("2026-10-30"),
            datePaiement: new Date("2026-10-30"),
            statut: "ECHOUE",
            stripePaymentIntentId: "pi_local_boris_echec"
        }
    })

    const PaiementDaphnee = await prisma.paiement.create({
        data: {
            commandeId: commandeDaphnee.commandeId,
            montantCents: commandeDaphnee.totalCents,
            dateEcheance: new Date("2026-11-13"),
            statut: "EN_ATTENTE",
            stripePaymentIntentId: "pi_local_daphnee"
        }
    })

    //COMMANDES JAZZ (démo 1 : remplissent le cours de Jazz)
    // Une commande payée par parent; montants calculés comme à la caisse (RM-03, RM-11).
    const inscriptionsJazz = [
        { compte: anne, numero: "CMD-2026-0004", eleves: [annabelle] },
        { compte: boris, numero: "CMD-2026-0005", eleves: [billy, bobby] },
        { compte: daphnee, numero: "CMD-2026-0006", eleves: [delphine] },
    ]
    for (const { compte, numero, eleves } of inscriptionsJazz) {
        const facture = calculerFacture(
            eleves.map((e) => ({ eleveId: e.eleveId, prixCents: coursJazz.prixSessionCents })),
        )
        await prisma.commande.create({
            data: {
                compteId: compte.compteId,
                numero,
                sousTotalCents: facture.sousTotalCents,
                rabaisCents: facture.rabaisCents,
                tpsCents: facture.tpsCents,
                tvqCents: facture.tvqCents,
                totalCents: facture.totalCents,
                modePaiement: "UNIQUE",
                statut: "PAYEE",
                stripeCheckoutSessionId: `cs_local_jazz_${compte.compteId}`,
                expireLe: new Date("2026-11-20"),
                inscriptions: {
                    create: eleves.map((e, i) => ({
                        eleveId: e.eleveId,
                        coursId: coursJazz.coursId,
                        prixInscriptionCents: coursJazz.prixSessionCents,
                        nomCoursSnapshot: coursJazz.nom,
                        rabaisCents: facture.lignes[i].rabaisCents,
                        tpsCents: facture.lignes[i].tpsCents,
                        tvqCents: facture.lignes[i].tvqCents,
                        statut: "CONFIRMEE" as const,
                    })),
                },
                paiements: {
                    create: {
                        montantCents: facture.totalCents,
                        dateEcheance: new Date("2026-11-20"),
                        datePaiement: new Date("2026-11-20"),
                        statut: "PAYE",
                        stripePaymentIntentId: `pi_local_jazz_${compte.compteId}`,
                    },
                },
            },
        })
    }

    //DEMANDE DE REMBOURSEMENT
    await prisma.demandeRemboursement.create({
        data: {
            commandeId: commandeBoris.commandeId,
            motif: "Bobby est malade pour toute la session.",
            montantCents: 8795,
            statut: "DEMANDEE",
        }
    })

    //EVENEMENTS WEBHOOK
    await prisma.evenementWebhook.create({
        data: { id: "evt_local_boris_paye", type: "checkout.session.completed" }
    })
}

main()
    .catch((erreur) => {
        console.error(erreur);
        process.exit(1)
    })
    .finally(() => prisma.$disconnect());