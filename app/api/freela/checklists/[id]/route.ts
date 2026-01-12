import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { createNotificationForAdmins } from '@/lib/notifications';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const { id } = await params;
        const checklistItemId = Number(id);

        const body = await req.json();
        const { completed } = body;

        // Buscar o item da checklist
        const checklistItem = await prisma.checklistItem.findUnique({
            where: { id: checklistItemId },
            include: {
                work: {
                    include: {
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
                },
            },
        });

        if (!checklistItem) {
            return NextResponse.json(
                { error: 'Item de checklist não encontrado' },
                { status: 404 }
            );
        }

        // Verificar se o freelancer logado é o responsável pelo trabalho
        const prestador = await prisma.prestador.findFirst({
            where: {
                user: {
                    email: session.user.email,
                },
            },
        });

        if (!prestador || checklistItem.work.freelancerId !== prestador.id) {
            return NextResponse.json(
                { error: 'Acesso negado' },
                { status: 403 }
            );
        }

        // Atualizar o status do item
        const updatedItem = await prisma.checklistItem.update({
            where: { id: checklistItemId },
            data: {
                completed: completed ?? false,
            },
            include: {
                work: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
            },
        });

        // Se foi marcado como completo, criar notificação para os admins
        if (completed === true && checklistItem.completed === false) {
            const freelancerName = checklistItem.work.freelancer?.user?.name || 'Freelancer';
            await createNotificationForAdmins(
                'Checklist Concluída',
                `O freelancer ${freelancerName} concluiu a tarefa "${checklistItem.text}" do trabalho "${checklistItem.work.title}"`
            );
        }

        return NextResponse.json(updatedItem, { status: 200 });
    } catch (err) {
        console.error('❌ [FREELA CHECKLIST UPDATE ERROR]:', err);
        return NextResponse.json(
            { error: 'Erro ao atualizar checklist' },
            { status: 500 }
        );
    }
}
