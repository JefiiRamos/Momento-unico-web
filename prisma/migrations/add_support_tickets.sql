-- Migration: Add SupportTicket model
-- Run this SQL manually if migrations are out of sync

-- Create enum SupportTicketStatus
CREATE TABLE IF NOT EXISTS `SupportTicketStatus` (
  `value` VARCHAR(191) NOT NULL,
  PRIMARY KEY (`value`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert enum values
INSERT IGNORE INTO `SupportTicketStatus` (`value`) VALUES ('ABERTO');
INSERT IGNORE INTO `SupportTicketStatus` (`value`) VALUES ('EM_ANDAMENTO');
INSERT IGNORE INTO `SupportTicketStatus` (`value`) VALUES ('RESPONDIDO');
INSERT IGNORE INTO `SupportTicketStatus` (`value`) VALUES ('FECHADO');

-- Create SupportTicket table
CREATE TABLE IF NOT EXISTS `SupportTicket` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `userId` INT NOT NULL,
  `category` VARCHAR(191) NOT NULL,
  `subject` VARCHAR(191) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('ABERTO', 'EM_ANDAMENTO', 'RESPONDIDO', 'FECHADO') NOT NULL DEFAULT 'ABERTO',
  `adminReply` TEXT NULL,
  `repliedBy` INT NULL,
  `repliedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `SupportTicket_userId_idx` (`userId`),
  INDEX `SupportTicket_status_idx` (`status`),
  INDEX `SupportTicket_createdAt_idx` (`createdAt`),
  CONSTRAINT `SupportTicket_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
