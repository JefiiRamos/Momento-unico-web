import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const email = session.user.email;

        // Buscar o Prestador pelo email do usuário
        const prestador = await prisma.prestador.findFirst({
            where: {
                user: {
                    email: email,
                },
            },
        });

        if (!prestador) {
            return NextResponse.json([], { status: 200 });
        }

        const prestadorId = prestador.id;
        const activities: any[] = [];

        // 1. Trabalhos atribuídos recentemente (últimos 7 dias)
        const recentWorks = await prisma.work.findMany({
            where: {
                freelancerId: prestadorId,
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // últimos 7 dias
                },
            },
            include: {
                user: {
                    select: {
                        name: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
            take: 10,
        });

        recentWorks.forEach((work) => {
            activities.push({
                id: `work-${work.id}`,
                type: 'work_assigned',
                text: `Novo trabalho atribuído: "${work.title}"`,
                workTitle: work.title,
                clientName: work.user?.name || work.client,
                createdAt: work.createdAt,
            });
        });

        // 2. Trabalhos com status alterado recentemente (últimos 7 dias)
        // Nota: Isso requer um campo updatedAt ou um log de mudanças. Por enquanto, vamos usar trabalhos atualizados recentemente
        const updatedWorks = await prisma.work.findMany({
            where: {
                freelancerId: prestadorId,
                status: {
                    in: ['EM_ANDAMENTO', 'CONCLUIDA'],
                },
            },
            include: {
                user: {
                    select: {
                        name: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
            take: 5,
        });

        updatedWorks.forEach((work) => {
            const statusText = work.status === 'CONCLUIDA' ? 'concluído' : 'em andamento';
            activities.push({
                id: `work-status-${work.id}`,
                type: 'work_status',
                text: `Trabalho "${work.title}" marcado como ${statusText}`,
                workTitle: work.title,
                status: work.status,
                createdAt: work.createdAt,
            });
        });

        // 3. Checklists concluídas recentemente (últimas 24 horas)
        const completedChecklists = await prisma.checklistItem.findMany({
            where: {
                completed: true,
                work: {
                    freelancerId: prestadorId,
                },
                updatedAt: {
                    gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // últimas 24 horas
                },
            },
            include: {
                work: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
            },
            orderBy: {
                updatedAt: 'desc',
            },
            take: 10,
        });

        completedChecklists.forEach((item) => {
            activities.push({
                id: `checklist-${item.id}`,
                type: 'checklist_completed',
                text: `Checklist concluída: "${item.text}"`,
                workTitle: item.work.title,
                checklistText: item.text,
                createdAt: item.updatedAt,
            });
        });

        // Ordenar todas as atividades por data (mais recente primeiro)
        activities.sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();
            return dateB - dateA;
        });

        // Limitar a 15 atividades mais recentes
        const limitedActivities = activities.slice(0, 15);

        return NextResponse.json(limitedActivities, { status: 200 });
    } catch (err) {
        console.error('❌ [FREELA ACTIVITIES ERROR]:', err);
        return NextResponse.json(
            { error: 'Erro ao buscar atividades' },
            { status: 500 }
        );
    }
}
