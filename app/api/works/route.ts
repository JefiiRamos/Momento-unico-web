import { NextResponse, NextRequest } from 'next/server';
import { PrismaClient } from '@prisma/client'; 

// CUIDADO: Reutilize a instância global do Prisma se possível (usando lib/prisma.ts)
const prisma = new PrismaClient();

// GET: Retorna a LISTA de todos os trabalhos
export async function GET(request: NextRequest) {
    try {
        // Busca todos os trabalhos
        const allWorks = await prisma.work.findMany(); 
        
        return NextResponse.json(allWorks, { status: 200 });
    } catch (error) {
        console.error("Erro ao listar todos os trabalhos:", error);
        // Garante que SEMPRE retorna um JSON válido em caso de erro (resolve o SyntaxError do frontend)
        return NextResponse.json({ message: "Erro interno do servidor ao buscar lista de trabalhos." }, { status: 500 });
    }
}
// POST: (Exemplo de como criar um novo trabalho)
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        
        // Usa prisma.work.create para criar um novo trabalho
        const newWork = await prisma.work.create({
            data: body,
        });

        return NextResponse.json(newWork, { status: 201 }); // 201 Created
    } catch (error) {
        console.error("Erro ao criar novo trabalho:", error);
        return NextResponse.json({ message: "Falha ao criar novo trabalho." }, { status: 500 });
    }
}