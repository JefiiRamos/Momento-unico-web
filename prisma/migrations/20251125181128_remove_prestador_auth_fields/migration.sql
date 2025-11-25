/*
  Warnings:

  - You are about to drop the column `email` on the `Prestador` table. All the data in the column will be lost.
  - You are about to drop the column `password` on the `Prestador` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX `Prestador_email_key` ON `Prestador`;

-- AlterTable
ALTER TABLE `Prestador` DROP COLUMN `email`,
    DROP COLUMN `password`;
