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

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
        });

        if (!user || user.role !== 'ADMIN') {
            return NextResponse.json(
                { error: 'Acesso negado' },
                { status: 403 }
            );
        }

        // Total de fotógrafos ativos
        const totalPhotographers = await prisma.prestador.count({
            where: { active: true },
        });

        // Total de trabalhos
        const totalWorks = await prisma.work.count();

        // Trabalhos concluídos este mês
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const completedWorksThisMonth = await prisma.work.count({
            where: {
                status: 'CONCLUIDA',
                createdAt: {
                    gte: startOfMonth,
                },
            },
        });

        // Total de clientes
        const totalClients = await prisma.user.count({
            where: { role: 'CLIENTE' },
        });

        // Pagamentos pendentes
        const pendingPayments = await prisma.payments.count({
            where: { status: 'Pendente' },
        });

        // Notas fiscais pendentes
        const pendingInvoices = await prisma.invoice.count({
            where: { status: 'PENDENTE' },
        });

        // Trabalhos por status
        const worksByStatus = {
            ABERTA: await prisma.work.count({ where: { status: 'ABERTA' } }),
            EM_ANDAMENTO: await prisma.work.count({ where: { status: 'EM_ANDAMENTO' } }),
            CONCLUIDA: await prisma.work.count({ where: { status: 'CONCLUIDA' } }),
            PENDENTE: await prisma.work.count({ where: { status: 'PENDENTE' } }),
        };

        return NextResponse.json(
            {
                totalPhotographers,
                totalWorks,
                completedWorksThisMonth,
                totalClients,
                pendingPayments,
                pendingInvoices,
                worksByStatus,
            },
            { status: 200 }
        );
    } catch (err) {
        console.error('ADMIN STATS ERROR:', err);
        return NextResponse.json(
            { error: 'Erro ao buscar estatísticas' },
            { status: 500 }
        );
    }
}
