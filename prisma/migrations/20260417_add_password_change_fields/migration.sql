-- AlterTable
ALTER TABLE `User` ADD COLUMN `requiresPasswordChange` BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN `passwordChangedAt` DATETIME(3) NULL;
