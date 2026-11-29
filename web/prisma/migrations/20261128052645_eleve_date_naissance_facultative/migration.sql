-- US-17, Loi 25 (minimisation) : la date de naissance du titulaire du compte
-- n'est pas recueillie. Elle reste obligatoire pour un enfant.
-- AlterTable
ALTER TABLE "Eleve" ALTER COLUMN "dateNaissance" DROP NOT NULL;

-- Contrainte ajoutée à la main (Prisma ne gère pas les CHECK, mais ne les retire pas).
ALTER TABLE "Eleve" ADD CONSTRAINT "Eleve_dateNaissance_enfant_check"
  CHECK ("estTitulaire" OR "dateNaissance" IS NOT NULL);
