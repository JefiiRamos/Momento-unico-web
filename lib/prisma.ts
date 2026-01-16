import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Configuração otimizada do Prisma para evitar "Too many connections"
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Log apenas erros e avisos, não todas as queries (reduz overhead)
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

// Garante que apenas uma instância seja criada (singleton pattern)
// Isso evita múltiplas conexões sendo abertas
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Em produção, garante que conexões sejam fechadas adequadamente
if (process.env.NODE_ENV === "production") {
  // Handlers para garantir que conexões sejam fechadas ao encerrar o processo
  process.on("beforeExit", async () => {
    await prisma.$disconnect();
  });

  process.on("SIGINT", async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
