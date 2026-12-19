-- Ouverture de la Guyane (18/12). Additive : un territoire, quatre zones, un interrupteur éteint.
-- À appliquer AVANT le déploiement du code qui lit PlatformConfig.guyaneOuverte (lib/platform :
-- une lecture ratée vaut « fermée », mais /admin/config sélectionne la colonne).
ALTER TYPE "Territoire" ADD VALUE IF NOT EXISTS 'GUYANE';
ALTER TYPE "ZoneGeographique" ADD VALUE IF NOT EXISTS 'GUYANE_CENTRE_LITTORAL';
ALTER TYPE "ZoneGeographique" ADD VALUE IF NOT EXISTS 'GUYANE_SAVANES';
ALTER TYPE "ZoneGeographique" ADD VALUE IF NOT EXISTS 'GUYANE_OUEST';
ALTER TYPE "ZoneGeographique" ADD VALUE IF NOT EXISTS 'GUYANE_EST';
ALTER TABLE "PlatformConfig" ADD COLUMN IF NOT EXISTS "guyaneOuverte" BOOLEAN NOT NULL DEFAULT false;
