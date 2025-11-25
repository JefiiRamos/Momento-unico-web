/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `Prestador` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `Prestador` ADD COLUMN `email` VARCHAR(191) NOT NULL DEFAULT 'placeholder-@exemplo.com',
    ADD COLUMN `password` VARCHAR(191) NOT NULL DEFAULT 'placeholder';

-- CreateIndex
CREATE UNIQUE INDEX `Prestador_email_key` ON `Prestador`(`email`);
