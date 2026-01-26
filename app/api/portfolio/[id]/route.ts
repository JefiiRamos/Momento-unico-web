import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// PUT - Atualizar post do portfólio
export async function PUT(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const { id } = await params;
        const portfolioId = parseInt(id);

        if (isNaN(portfolioId)) {
            return NextResponse.json(
                { error: 'ID inválido' },
                { status: 400 }
            );
        }

        // Buscar o usuário pelo ID (mais confiável que email, pois não muda)
        const user = await prisma.user.findUnique({
            where: { id: parseInt(session.user.id as string) },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        // Verificar se é um freelancer
        if (user.role !== 'PRESTADOR' && user.role !== 'FREELANCER') {
            return NextResponse.json(
                { error: 'Acesso negado. Apenas freelancers podem atualizar o portfólio.' },
                { status: 403 }
            );
        }

        // Verificar se o post pertence ao usuário
        const portfolio = await prisma.portfolio.findUnique({
            where: { id: portfolioId },
        });

        if (!portfolio) {
            return NextResponse.json(
                { error: 'Post não encontrado' },
                { status: 404 }
            );
        }

        if (portfolio.userId !== user.id) {
            return NextResponse.json(
                { error: 'Acesso negado. Você não pode editar este post.' },
                { status: 403 }
            );
        }

        const body = await req.json();
        const { caption } = body;

        // Atualizar post
        const updatedPortfolio = await prisma.portfolio.update({
            where: { id: portfolioId },
            data: {
                caption: caption || null,
            },
        });

        return NextResponse.json(updatedPortfolio, { status: 200 });
    } catch (error: any) {
        console.error('PUT /api/portfolio/[id] ERROR:', error);
        return NextResponse.json(
            { error: error.message || 'Erro ao atualizar post do portfólio.' },
            { status: 500 }
        );
    }
}

// DELETE - Deletar post do portfólio
export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const { id } = await params;
        const portfolioId = parseInt(id);

        if (isNaN(portfolioId)) {
            return NextResponse.json(
                { error: 'ID inválido' },
                { status: 400 }
            );
        }

        // Buscar o usuário pelo ID (mais confiável que email, pois não muda)
        const user = await prisma.user.findUnique({
            where: { id: parseInt(session.user.id as string) },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        // Verificar se é um freelancer
        if (user.role !== 'PRESTADOR' && user.role !== 'FREELANCER') {
            return NextResponse.json(
                { error: 'Acesso negado. Apenas freelancers podem deletar posts do portfólio.' },
                { status: 403 }
            );
        }

        // Verificar se o post pertence ao usuário
        const portfolio = await prisma.portfolio.findUnique({
            where: { id: portfolioId },
        });

        if (!portfolio) {
            return NextResponse.json(
                { error: 'Post não encontrado' },
                { status: 404 }
            );
        }

        if (portfolio.userId !== user.id) {
            return NextResponse.json(
                { error: 'Acesso negado. Você não pode deletar este post.' },
                { status: 403 }
            );
        }

        // Deletar post
        await prisma.portfolio.delete({
            where: { id: portfolioId },
        });

        return NextResponse.json({ success: true }, { status: 200 });
    } catch (error: any) {
        console.error('DELETE /api/portfolio/[id] ERROR:', error);
        return NextResponse.json(
            { error: error.message || 'Erro ao deletar post do portfólio.' },
            { status: 500 }
        );
    }
}
