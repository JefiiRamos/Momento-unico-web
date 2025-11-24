/*
  Warnings:

  - You are about to drop the column `clientId` on the `Agenda` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `NotificationClient` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `Payment` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `ServiceAgendado` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `Work` table. All the data in the column will be lost.
  - You are about to drop the `Client` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `userId` to the `Agenda` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `NotificationClient` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `Payment` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `ServiceAgendado` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `Work` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `Agenda` DROP FOREIGN KEY `Agenda_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `NotificationClient` DROP FOREIGN KEY `NotificationClient_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `Payment` DROP FOREIGN KEY `Payment_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `ServiceAgendado` DROP FOREIGN KEY `ServiceAgendado_clientId_fkey`;

-- DropForeignKey
ALTER TABLE `Work` DROP FOREIGN KEY `Work_clientId_fkey`;

-- DropIndex
DROP INDEX `Agenda_clientId_fkey` ON `Agenda`;

-- DropIndex
DROP INDEX `NotificationClient_clientId_fkey` ON `NotificationClient`;

-- DropIndex
DROP INDEX `Payment_clientId_fkey` ON `Payment`;

-- DropIndex
DROP INDEX `ServiceAgendado_clientId_fkey` ON `ServiceAgendado`;

-- DropIndex
DROP INDEX `Work_clientId_fkey` ON `Work`;

-- AlterTable
ALTER TABLE `Agenda` DROP COLUMN `clientId`,
    ADD COLUMN `userId` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `NotificationClient` DROP COLUMN `clientId`,
    ADD COLUMN `userId` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `Payment` DROP COLUMN `clientId`,
    ADD COLUMN `userId` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `ServiceAgendado` DROP COLUMN `clientId`,
    ADD COLUMN `userId` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `User` ADD COLUMN `address` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Work` DROP COLUMN `clientId`,
    ADD COLUMN `userId` INTEGER NOT NULL;

-- DropTable
DROP TABLE `Client`;

-- CreateIndex
CREATE INDEX `Agenda_userId_idx` ON `Agenda`(`userId`);

-- CreateIndex
CREATE INDEX `NotificationClient_userId_idx` ON `NotificationClient`(`userId`);

-- CreateIndex
CREATE INDEX `Payment_userId_idx` ON `Payment`(`userId`);

-- CreateIndex
CREATE INDEX `ServiceAgendado_userId_idx` ON `ServiceAgendado`(`userId`);

-- CreateIndex
CREATE INDEX `Work_userId_idx` ON `Work`(`userId`);

-- AddForeignKey
ALTER TABLE `Agenda` ADD CONSTRAINT `Agenda_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServiceAgendado` ADD CONSTRAINT `ServiceAgendado_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotificationClient` ADD CONSTRAINT `NotificationClient_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Work` ADD CONSTRAINT `Work_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
