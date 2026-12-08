-- AlterTable
ALTER TABLE "DemandeRemboursement" ADD COLUMN     "inscriptionId" INTEGER NOT NULL,
ADD COLUMN     "stripeRefundId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "DemandeRemboursement_stripeRefundId_key" ON "DemandeRemboursement"("stripeRefundId");

-- CreateIndex
CREATE INDEX "DemandeRemboursement_inscriptionId_idx" ON "DemandeRemboursement"("inscriptionId");

-- AddForeignKey
ALTER TABLE "DemandeRemboursement" ADD CONSTRAINT "DemandeRemboursement_inscriptionId_fkey" FOREIGN KEY ("inscriptionId") REFERENCES "InscriptionEleve"("inscriptionId") ON DELETE RESTRICT ON UPDATE CASCADE;

