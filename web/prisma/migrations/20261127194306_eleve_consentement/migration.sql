-- ENF-05 : date du consentement du parent à la collecte des renseignements de l'élève.
-- Les élèves existants reçoivent la date de la migration, puis la valeur par défaut est retirée.
ALTER TABLE "Eleve" ADD COLUMN "consentementLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Eleve" ALTER COLUMN "consentementLe" DROP DEFAULT;
