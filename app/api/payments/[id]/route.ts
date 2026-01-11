import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { createNotificationForAdmins } from '@/lib/notifications';

export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const paymentId = parseInt(id);

        if (isNaN(paymentId)) {
            return NextResponse.json(
                { error: 'ID inválido' },
                { status: 400 }
            );
        }

        const session = await getServerSession(authOptions);
        if (!session || !session.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        // Verificar se o usuário é admin
        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { role: true },
        });

        if (!user || user.role !== 'ADMIN') {
            return NextResponse.json(
                { error: 'Não autorizado' },
                { status: 403 }
            );
        }

        const body = await req.json();
        const { status: newStatus, method, amount } = body;

        // Validar status
        const validStatuses = ['pendente', 'em andamento', 'concluida', 'pago', 'cancelado'];
        if (newStatus && !validStatuses.includes(newStatus.toLowerCase())) {
            return NextResponse.json(
                { error: 'Status inválido' },
                { status: 400 }
            );
        }

        // Verificar se o pagamento existe
        const existingPayment = await prisma.payments.findUnique({
            where: { id: paymentId },
        });

        if (!existingPayment) {
            return NextResponse.json(
                { error: 'Pagamento não encontrado' },
                { status: 404 }
            );
        }

        // Atualizar pagamento
        const updatedPayment = await prisma.payments.update({
            where: { id: paymentId },
            data: {
                ...(newStatus && { status: newStatus.toLowerCase() }),
                ...(method && { method }),
                ...(amount !== undefined && { amount: parseFloat(amount) }),
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
        });

        // Notificações de pagamentos para clientes foram removidas

        return NextResponse.json(updatedPayment, { status: 200 });
    } catch (error: any) {
        console.error('Erro ao atualizar pagamento:', error);
        return NextResponse.json(
            { error: 'Erro ao atualizar pagamento' },
            { status: 500 }
        );
    }
}
