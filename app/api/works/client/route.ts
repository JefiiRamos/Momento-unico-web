import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        // Buscar o usuário pelo email
        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        // Buscar todos os trabalhos do cliente
        const works = await prisma.work.findMany({
            where: {
                userId: user.id,
            },
            orderBy: { createdAt: 'desc' },
            include: {
                images: true,
                checklistItems: {
                    orderBy: { order: 'asc' },
                },
                attachments: {
                    orderBy: { createdAt: 'desc' },
                },
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                freelancer: {
                    include: {
                        user: true,
                    },
                },
            },
        });

        return NextResponse.json(works, { status: 200 });
    } catch (error) {
        console.error('GET /api/works/client ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao listar trabalhos do cliente.' },
            { status: 500 }
        );
    }
}
