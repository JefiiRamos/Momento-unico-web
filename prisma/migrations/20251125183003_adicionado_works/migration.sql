-- AlterTable
ALTER TABLE `Work` ADD COLUMN `client` VARCHAR(191) NOT NULL DEFAULT 'Cliente Desconhecido',
    ADD COLUMN `details` VARCHAR(191) NULL,
    ADD COLUMN `difficulty` VARCHAR(191) NOT NULL DEFAULT 'Média',
    ADD COLUMN `dueDate` VARCHAR(191) NOT NULL DEFAULT '01/01/2000',
    ADD COLUMN `freelancerResponsible` VARCHAR(191) NOT NULL DEFAULT 'Não Atribuído',
    ADD COLUMN `observation` VARCHAR(191) NULL,
    ADD COLUMN `technicalDescription` VARCHAR(191) NULL,
    ADD COLUMN `urgency` VARCHAR(191) NOT NULL DEFAULT 'Baixa';
