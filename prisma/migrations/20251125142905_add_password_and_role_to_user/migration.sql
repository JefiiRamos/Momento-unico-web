/*
  Warnings:

  - You are about to drop the column `active` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `address` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `User` table. All the data in the column will be lost.
  - You are about to alter the column `status` on the `Work` table. The data in that column could be lost. The data in that column will be cast from `Enum(EnumId(0))` to `VarChar(191)`.

*/
-- AlterTable
ALTER TABLE `User` DROP COLUMN `active`,
    DROP COLUMN `address`,
    DROP COLUMN `phone`;

-- AlterTable
ALTER TABLE `Work` MODIFY `status` VARCHAR(191) NOT NULL;
