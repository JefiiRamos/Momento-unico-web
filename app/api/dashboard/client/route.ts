import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { WorkStatus } from '@prisma/client';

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

        // Buscar próximo evento (trabalho mais próximo que não esteja concluído)
        const upcomingWorks = await prisma.work.findMany({
            where: {
                userId: user.id,
                status: {
                    not: WorkStatus.CONCLUIDA,
                },
            },
            include: {
                freelancer: {
                    include: {
                        user: {
                            select: {
                                name: true,
                                email: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 1,
        });

        // Buscar trabalhos concluídos com imagens (momentos recentes)
        const completedWorks = await prisma.work.findMany({
            where: {
                userId: user.id,
                status: WorkStatus.CONCLUIDA,
            },
            include: {
                images: {
                    orderBy: { createdAt: 'asc' },
                    take: 1, // Pegar apenas a primeira imagem como capa
                },
                freelancer: {
                    include: {
                        user: {
                            select: {
                                name: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 6, // Limitar a 6 trabalhos recentes
        });

        // Formatar próximo evento
        const nextEvent = upcomingWorks.length > 0
            ? {
                title: upcomingWorks[0].title,
                photographer: upcomingWorks[0].freelancer?.user?.name || 'Não atribuído',
                date: upcomingWorks[0].dueDate,
                location: upcomingWorks[0].location || 'Não informado',
            }
            : null;

        // Formatar momentos recentes
        const recentMoments = completedWorks
            .filter((work) => work.images.length > 0) // Apenas trabalhos com imagens
            .map((work) => ({
                id: work.id.toString(),
                title: work.title,
                date: work.dueDate,
                coverImage: work.images[0]?.url || '',
            }));

        // Estatísticas do cliente
        const totalWorks = await prisma.work.count({
            where: { userId: user.id },
        });

        const worksInProgress = await prisma.work.count({
            where: {
                userId: user.id,
                status: {
                    in: [WorkStatus.ABERTA, WorkStatus.EM_ANDAMENTO, WorkStatus.PENDENTE],
                },
            },
        });

        const completedWorksCount = await prisma.work.count({
            where: {
                userId: user.id,
                status: WorkStatus.CONCLUIDA,
            },
        });

        const unreadNotifications = await prisma.notificationClient.count({
            where: {
                userId: user.id,
                read: false,
            },
        });

        return NextResponse.json(
            {
                nextEvent,
                recentMoments,
                stats: {
                    totalWorks,
                    worksInProgress,
                    completedWorks: completedWorksCount,
                    unreadNotifications,
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('DASHBOARD CLIENT ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar dados do dashboard' },
            { status: 500 }
        );
    }
}
