/*
  Warnings:

  - You are about to drop the column `adressePostale` on the `CompteUtilisateur` table. All the data in the column will be lost.
  - You are about to drop the column `nom` on the `Professeur` table. All the data in the column will be lost.
  - You are about to drop the column `prenom` on the `Professeur` table. All the data in the column will be lost.
  - Added the required column `telephone` to the `CompteUtilisateur` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CompteUtilisateur" DROP COLUMN "adressePostale",
ADD COLUMN     "telephone" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Professeur" DROP COLUMN "nom",
DROP COLUMN "prenom";
