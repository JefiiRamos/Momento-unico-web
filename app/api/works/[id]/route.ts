import { WorkStatus } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { notifyWorkUpdated } from '@/lib/notifications';

// ✅ Interface ÚNICA
interface Params {
    params: Promise<{
        id: string;
    }>;
}

// ✅ Função para normalizar status corretamente
function normalizeStatus(status: string): WorkStatus | null {
    if (!status) return null;

    // Mapeamento direto de status do frontend para enum do banco
    const statusMap: Record<string, WorkStatus> = {
        'aberta': WorkStatus.ABERTA,
        'em andamento': WorkStatus.EM_ANDAMENTO,
        'em_andamento': WorkStatus.EM_ANDAMENTO,
        'concluída': WorkStatus.CONCLUIDA,
        'concluida': WorkStatus.CONCLUIDA,
        'pendente': WorkStatus.PENDENTE,
        // Valores já no formato do enum
        'ABERTA': WorkStatus.ABERTA,
        'EM_ANDAMENTO': WorkStatus.EM_ANDAMENTO,
        'CONCLUIDA': WorkStatus.CONCLUIDA,
        'CONCLUÍDA': WorkStatus.CONCLUIDA,
        'PENDENTE': WorkStatus.PENDENTE,
    };

    const lowerStatus = status.toLowerCase().trim();
    
    // Tenta encontrar no mapa primeiro
    if (statusMap[lowerStatus]) {
        return statusMap[lowerStatus];
    }

    // Se não encontrou, tenta normalizar
    const normalized = status
        .toUpperCase()
        .normalize('NFD') // remove acentos
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ /g, '_'); // espaços viram _

    if (Object.values(WorkStatus).includes(normalized as WorkStatus)) {
        return normalized as WorkStatus;
    }

    console.error('Status não reconhecido:', status, 'normalized:', normalized);
    return null;
}

// ----------------------------------------------------------------------
// ✅ GET
// ----------------------------------------------------------------------
export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const workId = Number(id);

        console.log('entrei aqui 2');

        const work = await prisma.work.findUnique({
            where: { id: workId },
            include: {
                images: true, // 👈 aqui também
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
                    include: { user: true },
                },
            },
        });

        if (!work) {
            return NextResponse.json(
                { error: 'Trabalho não encontrado' },
                { status: 404 }
            );
        }

        return NextResponse.json(work, { status: 200 });
    } catch (error) {
        console.error('WORK DETAIL GET ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar trabalho.' },
            { status: 500 }
        );
    }
}

// ----------------------------------------------------------------------
// ✅ PUT
// ----------------------------------------------------------------------
export async function PUT(request: NextRequest, { params }: Params) {
    try {
        // Verificar autenticação
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json(
                { message: 'Não autenticado.' },
                { status: 401 }
            );
        }

        // Verificar se é admin
        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { role: true },
        });

        if (!user || user.role !== 'ADMIN') {
            return NextResponse.json(
                { message: 'Acesso negado. Apenas administradores podem editar trabalhos.' },
                { status: 403 }
            );
        }

        const { id } = await params;
        const workId = Number(id);
        if (isNaN(workId)) {
            return NextResponse.json(
                { message: 'ID inválido.' },
                { status: 400 }
            );
        }

        const body = await request.json();

        // Buscar trabalho atual para comparar status
        const currentWork = await prisma.work.findUnique({
            where: { id: workId },
            select: {
                title: true,
                status: true,
                userId: true,
            },
        });

        if (!currentWork) {
            return NextResponse.json(
                { message: 'Trabalho não encontrado.' },
                { status: 404 }
            );
        }

        // Se apenas status foi enviado, atualizar apenas o status
        const dataToUpdate: any = {};
        let statusChanged = false;
        
        if (body.status !== undefined) {
            console.log('Status recebido:', body.status);
            const normalized = normalizeStatus(body.status);
            console.log('Status normalizado:', normalized);
            
            if (normalized) {
                // Verificar se o status realmente mudou
                if (currentWork.status !== normalized) {
                    statusChanged = true;
                }
                dataToUpdate.status = normalized;
            } else {
                return NextResponse.json(
                    { message: `Status inválido: "${body.status}". Status válidos: "aberta", "em andamento", "concluída", "pendente"` },
                    { status: 400 }
                );
            }
        }

        // Se outros campos foram enviados, atualizar também
        if (body.title !== undefined) dataToUpdate.title = body.title;
        if (body.client !== undefined) dataToUpdate.client = body.client;
        if (body.date !== undefined || body.dueDate !== undefined) {
            dataToUpdate.dueDate = body.date || body.dueDate;
        }
        if (body.urgency !== undefined) dataToUpdate.urgency = body.urgency;
        if (body.difficulty !== undefined) dataToUpdate.difficulty = body.difficulty;
        if (body.details !== undefined) dataToUpdate.details = body.details;
        if (body.technicalDescription !== undefined) dataToUpdate.technicalDescription = body.technicalDescription;
        if (body.observation !== undefined) dataToUpdate.observation = body.observation;
        if (body.description !== undefined) dataToUpdate.description = body.description;
        if (body.location !== undefined) dataToUpdate.location = body.location;
        if (body.freelancerId !== undefined) dataToUpdate.freelancerId = body.freelancerId ?? null;
        if (body.userId !== undefined) dataToUpdate.userId = body.userId ?? null;

        const updatedWork = await prisma.work.update({
            where: { id: workId },
            data: dataToUpdate,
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
                    include: { user: true },
                },
            },
        });

        // Criar notificação se o status mudou e o trabalho tem um cliente associado
        if (statusChanged && updatedWork.userId) {
            const statusLabels: Record<string, string> = {
                'ABERTA': 'Aberta',
                'EM_ANDAMENTO': 'Em Andamento',
                'CONCLUIDA': 'Concluída',
                'PENDENTE': 'Pendente',
            };
            
            const statusLabel = statusLabels[updatedWork.status || 'ABERTA'] || updatedWork.status;
            
            try {
                await notifyWorkUpdated({
                    id: updatedWork.id,
                    title: updatedWork.title,
                    userId: updatedWork.userId,
                    status: statusLabel,
                });
            } catch (notifError) {
                console.error('Erro ao criar notificação de trabalho atualizado:', notifError);
                // Não falha a requisição se a notificação falhar
            }
        }

        return NextResponse.json(updatedWork, { status: 200 });
    } catch (error: any) {
        console.error('PUT WORK ERROR:', error);

        if (error.code === 'P2025') {
            return NextResponse.json(
                { message: 'Trabalho não encontrado para atualização.' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { message: 'Erro ao atualizar trabalho.', error: error.message },
            { status: 500 }
        );
    }
}

// ----------------------------------------------------------------------
// ✅ DELETE
// ----------------------------------------------------------------------
export async function DELETE(request: NextRequest, { params }: Params) {
    try {
        // Verificar autenticação
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json(
                { message: 'Não autenticado.' },
                { status: 401 }
            );
        }

        // Verificar se é admin
        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { role: true },
        });

        if (!user || user.role !== 'ADMIN') {
            return NextResponse.json(
                { message: 'Acesso negado. Apenas administradores podem excluir trabalhos.' },
                { status: 403 }
            );
        }

        const { id } = await params;
        const workId = Number(id);
        if (isNaN(workId)) {
            return NextResponse.json(
                { message: 'ID inválido.' },
                { status: 400 }
            );
        }

        await prisma.work.delete({
            where: { id: workId },
        });

        return new NextResponse(null, { status: 204 });
    } catch (error: any) {
        console.error('DELETE WORK ERROR:', error);

        if (error.code === 'P2025') {
            return NextResponse.json(
                { message: 'Trabalho não encontrado para exclusão.' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { message: 'Erro ao excluir trabalho.' },
            { status: 500 }
        );
    }
}
