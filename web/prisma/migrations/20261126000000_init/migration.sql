-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "NomRole" AS ENUM ('PARENT', 'ADMIN', 'PROFESSEUR');

-- CreateEnum
CREATE TYPE "StatutCommande" AS ENUM ('PANIER', 'EN_ATTENTE_PAIEMENT', 'PAYEE', 'EN_COURS_VERSEMENTS', 'EN_RETARD', 'ANNULEE', 'REMBOURSEE');

-- CreateEnum
CREATE TYPE "StatutInscription" AS ENUM ('EN_ATTENTE_PAIEMENT', 'CONFIRMEE', 'ANNULEE', 'REMBOURSEE');

-- CreateEnum
CREATE TYPE "StatutPaiement" AS ENUM ('EN_ATTENTE', 'PAYE', 'ECHOUE');

-- CreateEnum
CREATE TYPE "StatutRemboursement" AS ENUM ('DEMANDEE', 'APPROUVEE', 'REFUSEE', 'REMBOURSEE');

-- CreateEnum
CREATE TYPE "JourSemaine" AS ENUM ('LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI', 'DIMANCHE');

-- CreateEnum
CREATE TYPE "ModePaiement" AS ENUM ('UNIQUE', 'VERSEMENTS_MENSUELS');

-- CreateEnum
CREATE TYPE "Saison" AS ENUM ('HIVER', 'PRINTEMPS', 'ETE', 'AUTOMNE');

-- CreateTable
CREATE TABLE "CompteUtilisateur" (
    "compteId" SERIAL NOT NULL,
    "clerkId" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "stripeCustomerId" TEXT,
    "anonymiseLe" TIMESTAMP(3),
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompteUtilisateur_pkey" PRIMARY KEY ("compteId")
);

-- CreateTable
CREATE TABLE "Role" (
    "roleId" SERIAL NOT NULL,
    "nom" "NomRole" NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("roleId")
);

-- CreateTable
CREATE TABLE "CompteUtilisateurRole" (
    "compteId" INTEGER NOT NULL,
    "roleId" INTEGER NOT NULL,

    CONSTRAINT "CompteUtilisateurRole_pkey" PRIMARY KEY ("compteId","roleId")
);

-- CreateTable
CREATE TABLE "Eleve" (
    "eleveId" SERIAL NOT NULL,
    "compteId" INTEGER NOT NULL,
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "dateNaissance" DATE NOT NULL,

    CONSTRAINT "Eleve_pkey" PRIMARY KEY ("eleveId")
);

-- CreateTable
CREATE TABLE "Professeur" (
    "professeurId" SERIAL NOT NULL,
    "compteId" INTEGER NOT NULL,

    CONSTRAINT "Professeur_pkey" PRIMARY KEY ("professeurId")
);

-- CreateTable
CREATE TABLE "Cours" (
    "coursId" SERIAL NOT NULL,
    "salleId" INTEGER NOT NULL,
    "professeurId" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "discipline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "jourSemaine" "JourSemaine" NOT NULL,
    "heureDebut" TIME(0) NOT NULL,
    "dureeMinutes" INTEGER NOT NULL,
    "nombreCours" INTEGER NOT NULL,
    "capacite" INTEGER NOT NULL,
    "prixSessionCents" INTEGER NOT NULL,
    "session" "Saison" NOT NULL,
    "dateDebutSession" DATE NOT NULL,
    "annee" INTEGER NOT NULL,

    CONSTRAINT "Cours_pkey" PRIMARY KEY ("coursId")
);

-- CreateTable
CREATE TABLE "Commande" (
    "commandeId" SERIAL NOT NULL,
    "compteId" INTEGER NOT NULL,
    "numero" TEXT NOT NULL,
    "sousTotalCents" INTEGER NOT NULL,
    "rabaisCents" INTEGER NOT NULL DEFAULT 0,
    "tpsCents" INTEGER NOT NULL DEFAULT 0,
    "tvqCents" INTEGER NOT NULL DEFAULT 0,
    "totalCents" INTEGER NOT NULL,
    "modePaiement" "ModePaiement" NOT NULL DEFAULT 'UNIQUE',
    "statut" "StatutCommande" NOT NULL DEFAULT 'PANIER',
    "stripeCheckoutSessionId" TEXT,
    "stripeSubscriptionId" TEXT,
    "finPeriodeCourante" TIMESTAMP(3),
    "expireLe" TIMESTAMP(3) NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Commande_pkey" PRIMARY KEY ("commandeId")
);

-- CreateTable
CREATE TABLE "InscriptionEleve" (
    "inscriptionId" SERIAL NOT NULL,
    "commandeId" INTEGER NOT NULL,
    "eleveId" INTEGER NOT NULL,
    "coursId" INTEGER NOT NULL,
    "dateInscription" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "prixInscriptionCents" INTEGER NOT NULL,
    "nomCoursSnapshot" TEXT NOT NULL,
    "rabaisCents" INTEGER NOT NULL DEFAULT 0,
    "tpsCents" INTEGER NOT NULL DEFAULT 0,
    "tvqCents" INTEGER NOT NULL DEFAULT 0,
    "statut" "StatutInscription" NOT NULL DEFAULT 'EN_ATTENTE_PAIEMENT',

    CONSTRAINT "InscriptionEleve_pkey" PRIMARY KEY ("inscriptionId")
);

-- CreateTable
CREATE TABLE "Paiement" (
    "paiementId" SERIAL NOT NULL,
    "commandeId" INTEGER NOT NULL,
    "montantCents" INTEGER NOT NULL,
    "dateEcheance" DATE NOT NULL,
    "datePaiement" TIMESTAMP(3),
    "statut" "StatutPaiement" NOT NULL DEFAULT 'EN_ATTENTE',
    "stripePaymentIntentId" TEXT,
    "stripeInvoiceId" TEXT,

    CONSTRAINT "Paiement_pkey" PRIMARY KEY ("paiementId")
);

-- CreateTable
CREATE TABLE "Salle" (
    "salleId" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "capacite" INTEGER NOT NULL,

    CONSTRAINT "Salle_pkey" PRIMARY KEY ("salleId")
);

-- CreateTable
CREATE TABLE "DemandeRemboursement" (
    "demandeId" SERIAL NOT NULL,
    "commandeId" INTEGER NOT NULL,
    "motif" TEXT NOT NULL,
    "montantCents" INTEGER NOT NULL,
    "statut" "StatutRemboursement" NOT NULL DEFAULT 'DEMANDEE',
    "demandeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "traiteLe" TIMESTAMP(3),

    CONSTRAINT "DemandeRemboursement_pkey" PRIMARY KEY ("demandeId")
);

-- CreateTable
CREATE TABLE "EvenementWebhook" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "recuLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvenementWebhook_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompteUtilisateur_clerkId_key" ON "CompteUtilisateur"("clerkId");

-- CreateIndex
CREATE UNIQUE INDEX "CompteUtilisateur_email_key" ON "CompteUtilisateur"("email");

-- CreateIndex
CREATE UNIQUE INDEX "CompteUtilisateur_stripeCustomerId_key" ON "CompteUtilisateur"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Role_nom_key" ON "Role"("nom");

-- CreateIndex
CREATE INDEX "CompteUtilisateurRole_roleId_idx" ON "CompteUtilisateurRole"("roleId");

-- CreateIndex
CREATE INDEX "Eleve_compteId_idx" ON "Eleve"("compteId");

-- CreateIndex
CREATE UNIQUE INDEX "Professeur_compteId_key" ON "Professeur"("compteId");

-- CreateIndex
CREATE INDEX "Cours_salleId_idx" ON "Cours"("salleId");

-- CreateIndex
CREATE INDEX "Cours_professeurId_idx" ON "Cours"("professeurId");

-- CreateIndex
CREATE UNIQUE INDEX "Commande_numero_key" ON "Commande"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "Commande_stripeCheckoutSessionId_key" ON "Commande"("stripeCheckoutSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Commande_stripeSubscriptionId_key" ON "Commande"("stripeSubscriptionId");

-- CreateIndex
CREATE INDEX "Commande_compteId_idx" ON "Commande"("compteId");

-- CreateIndex
CREATE INDEX "Commande_statut_idx" ON "Commande"("statut");

-- CreateIndex
CREATE INDEX "Commande_expireLe_idx" ON "Commande"("expireLe");

-- CreateIndex
CREATE INDEX "InscriptionEleve_commandeId_idx" ON "InscriptionEleve"("commandeId");

-- CreateIndex
CREATE INDEX "InscriptionEleve_eleveId_idx" ON "InscriptionEleve"("eleveId");

-- CreateIndex
CREATE INDEX "InscriptionEleve_coursId_idx" ON "InscriptionEleve"("coursId");

-- CreateIndex
CREATE UNIQUE INDEX "InscriptionEleve_commandeId_eleveId_coursId_key" ON "InscriptionEleve"("commandeId", "eleveId", "coursId");

-- CreateIndex
CREATE UNIQUE INDEX "Paiement_stripePaymentIntentId_key" ON "Paiement"("stripePaymentIntentId");

-- CreateIndex
CREATE INDEX "Paiement_commandeId_idx" ON "Paiement"("commandeId");

-- CreateIndex
CREATE INDEX "DemandeRemboursement_commandeId_idx" ON "DemandeRemboursement"("commandeId");

-- CreateIndex
CREATE INDEX "DemandeRemboursement_statut_idx" ON "DemandeRemboursement"("statut");

-- AddForeignKey
ALTER TABLE "CompteUtilisateurRole" ADD CONSTRAINT "CompteUtilisateurRole_compteId_fkey" FOREIGN KEY ("compteId") REFERENCES "CompteUtilisateur"("compteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompteUtilisateurRole" ADD CONSTRAINT "CompteUtilisateurRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("roleId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Eleve" ADD CONSTRAINT "Eleve_compteId_fkey" FOREIGN KEY ("compteId") REFERENCES "CompteUtilisateur"("compteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Professeur" ADD CONSTRAINT "Professeur_compteId_fkey" FOREIGN KEY ("compteId") REFERENCES "CompteUtilisateur"("compteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cours" ADD CONSTRAINT "Cours_salleId_fkey" FOREIGN KEY ("salleId") REFERENCES "Salle"("salleId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cours" ADD CONSTRAINT "Cours_professeurId_fkey" FOREIGN KEY ("professeurId") REFERENCES "Professeur"("professeurId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commande" ADD CONSTRAINT "Commande_compteId_fkey" FOREIGN KEY ("compteId") REFERENCES "CompteUtilisateur"("compteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionEleve" ADD CONSTRAINT "InscriptionEleve_commandeId_fkey" FOREIGN KEY ("commandeId") REFERENCES "Commande"("commandeId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionEleve" ADD CONSTRAINT "InscriptionEleve_eleveId_fkey" FOREIGN KEY ("eleveId") REFERENCES "Eleve"("eleveId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionEleve" ADD CONSTRAINT "InscriptionEleve_coursId_fkey" FOREIGN KEY ("coursId") REFERENCES "Cours"("coursId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paiement" ADD CONSTRAINT "Paiement_commandeId_fkey" FOREIGN KEY ("commandeId") REFERENCES "Commande"("commandeId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandeRemboursement" ADD CONSTRAINT "DemandeRemboursement_commandeId_fkey" FOREIGN KEY ("commandeId") REFERENCES "Commande"("commandeId") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Contraintes CHECK (cahier des charges, § 7)
ALTER TABLE "Cours" ADD CONSTRAINT "Cours_capacite_check" CHECK ("capacite" > 0);
ALTER TABLE "Cours" ADD CONSTRAINT "Cours_prixSessionCents_check" CHECK ("prixSessionCents" >= 0);
ALTER TABLE "Commande" ADD CONSTRAINT "Commande_totalCents_check" CHECK ("totalCents" >= 0);
