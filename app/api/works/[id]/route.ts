import { NextResponse, NextRequest } from 'next/server';
import { PrismaClient } from '@prisma/client'; 

// Cria uma instância global do Prisma Client (boa prática para Next.js)
const prisma = new PrismaClient();

// Define a interface para os parâmetros da rota (necessário para rotas dinâmicas)
interface Params {
    params: {
        id: string;
    }
}

// ----------------------------------------------------------------------
// 1. GET: Retorna um trabalho específico pelo ID
// ----------------------------------------------------------------------
export async function GET(request: NextRequest, { params }: Params) {
    try {
        const { id } = params;
        
        // Converte o id (string da URL) para número (Int)
        const worksId = parseInt(id);
        if (isNaN(worksId)) {
            return NextResponse.json({ message: "ID inválido." }, { status: 400 });
        }

        const works = await prisma.work.findUnique({
            where: { id: worksId },
        });

        if (!works) {
            return NextResponse.json({ message: `Trabalho com ID ${id} não encontrado.` }, { status: 404 });
        }

        return NextResponse.json(works, { status: 200 });
    } catch (error) {
        console.error(`Erro ao buscar trabalho ${params.id}:`, error);
        return NextResponse.json({ message: "Erro interno do servidor." }, { status: 500 });
    }
}

// ----------------------------------------------------------------------
// 2. PUT: Atualiza (Edita) um trabalho específico pelo ID
// ----------------------------------------------------------------------
export async function PUT(request: NextRequest, { params }: Params) {
    try {
        const { id } = params;
        const body = await request.json(); // Pega os dados JSON para atualização

        // Converte o id (string da URL) para número (Int)
        const workId = parseInt(id);
        if (isNaN(workId)) {
            return NextResponse.json({ message: "ID inválido." }, { status: 400 });
        }
        
        // Usa prisma.work.update para atualizar o registro
        const updatedWork = await prisma.work.update({
            where: { id: workId },
            data: body, // Os dados de atualização vêm do body
        });

        return NextResponse.json(updatedWork, { status: 200 });
    } catch (error: any) {
        console.error(`Erro ao atualizar trabalho ${params.id}:`, error);
        
        // Trata o erro P2025 (registro não encontrado para update)
        if (error.code === 'P2025') {
            return NextResponse.json({ message: `Trabalho com ID ${params.id} não encontrado para atualização.` }, { status: 404 });
        }

        return NextResponse.json({ message: "Erro ao atualizar trabalho." }, { status: 500 });
    }
}

// ----------------------------------------------------------------------
// 3. DELETE: Exclui um trabalho específico pelo ID
// ----------------------------------------------------------------------

interface Params {
    params: {
        id: string;
    }
}

export async function DELETE(request: NextRequest, { params }: Params) {
    try {
        const { id } = params;
        
        // Converte o id (string da URL) para número (Int)
        const workId = parseInt(id);
        if (isNaN(workId)) {
            return NextResponse.json({ message: "ID inválido." }, { status: 400 });
        }

        // Usa prisma.work.delete para remover o registro
        await prisma.work.delete({
            where: { id: workId },
        });

        // Retorna 204 No Content para exclusão bem-sucedida
        return new NextResponse(null, { status: 204 }); 
    } catch (error: any) {
        console.error(`Erro ao excluir trabalho ${params.id}:`, error);

        // Verifica se o erro é o P2025 (registro não encontrado no delete)
        if (error.code === 'P2025') {
             return NextResponse.json({ message: `Trabalho com ID ${params.id} não encontrado para exclusão.` }, { status: 404 });
        }
        
        return NextResponse.json({ message: "Erro interno do servidor." }, { status: 500 });
    }
}