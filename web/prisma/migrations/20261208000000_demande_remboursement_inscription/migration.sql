-- US-11 (#76) : une demande de remboursement porte sur une inscription.
-- La table peut déjà contenir des demandes (ex. celle du seed en production) :
-- on ajoute la colonne sans NOT NULL, on la remplit, puis on la rend obligatoire.
-- Si une demande existante n'a aucune inscription dans sa commande, SET NOT NULL
-- échoue et la migration s'arrête sans rien changer (à corriger à la main).

-- AlterTable
ALTER TABLE "DemandeRemboursement" ADD COLUMN     "inscriptionId" INTEGER,
ADD COLUMN     "stripeRefundId" TEXT;

-- Remplissage : l'inscription de la même commande dont le montant payé
-- (prix - rabais + TPS + TVQ) égale le montant demandé; sinon, la première
-- inscription de la commande.
UPDATE "DemandeRemboursement" d
SET "inscriptionId" = COALESCE(
  (SELECT MIN(i."inscriptionId") FROM "InscriptionEleve" i
    WHERE i."commandeId" = d."commandeId"
      AND i."prixInscriptionCents" - i."rabaisCents" + i."tpsCents" + i."tvqCents" = d."montantCents"),
  (SELECT MIN(i."inscriptionId") FROM "InscriptionEleve" i
    WHERE i."commandeId" = d."commandeId")
);

ALTER TABLE "DemandeRemboursement" ALTER COLUMN "inscriptionId" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "DemandeRemboursement_stripeRefundId_key" ON "DemandeRemboursement"("stripeRefundId");

-- CreateIndex
CREATE INDEX "DemandeRemboursement_inscriptionId_idx" ON "DemandeRemboursement"("inscriptionId");

-- AddForeignKey
ALTER TABLE "DemandeRemboursement" ADD CONSTRAINT "DemandeRemboursement_inscriptionId_fkey" FOREIGN KEY ("inscriptionId") REFERENCES "InscriptionEleve"("inscriptionId") ON DELETE RESTRICT ON UPDATE CASCADE;
