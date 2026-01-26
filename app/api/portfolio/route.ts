import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// GET - Buscar portfólio do freelancer autenticado
export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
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
                { error: 'Acesso negado. Apenas freelancers podem acessar o portfólio.' },
                { status: 403 }
            );
        }

        // Buscar portfólio do usuário
        const portfolios = await prisma.portfolio.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json(portfolios, { status: 200 });
    } catch (error) {
        console.error('GET /api/portfolio ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar portfólio.' },
            { status: 500 }
        );
    }
}

// POST - Criar novo post no portfólio
export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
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
                { error: 'Acesso negado. Apenas freelancers podem criar posts no portfólio.' },
                { status: 403 }
            );
        }

        const body = await req.json();
        const { imageUrl, caption } = body;

        if (!imageUrl) {
            return NextResponse.json(
                { error: 'URL da imagem é obrigatória' },
                { status: 400 }
            );
        }

        // Criar novo post no portfólio
        const portfolio = await prisma.portfolio.create({
            data: {
                userId: user.id,
                imageUrl,
                caption: caption || null,
            },
        });

        return NextResponse.json(portfolio, { status: 201 });
    } catch (error: any) {
        console.error('POST /api/portfolio ERROR:', error);
        return NextResponse.json(
            { error: error.message || 'Erro ao criar post no portfólio.' },
            { status: 500 }
        );
    }
}
