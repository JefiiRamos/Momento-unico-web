// prisma.config.ts
import 'dotenv/config'; // <- carrega o .env
import { defineConfig, env } from 'prisma/config'; // ou de '@prisma/config' se for essa a versão

export default defineConfig({
    schema: './prisma/schema.prisma',
    datasource: {
        // Lê da variável de ambiente de forma segura
        url: env('DATABASE_URL'),
    },
});
