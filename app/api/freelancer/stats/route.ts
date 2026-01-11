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

        // Buscar o prestador do usuário logado
        const user = await prisma.user.findUnique({
            where: { email },
            include: { prestador: true },
        });

        if (!user || !user.prestador) {
            return NextResponse.json(
                { openJobs: 0, completedJobs: 0 },
                { status: 200 }
            );
        }

        const prestadorId = user.prestador.id;

        // Contar trabalhos abertos (status diferente de CONCLUIDA)
        const openJobs = await prisma.work.count({
            where: {
                freelancerId: prestadorId,
                status: {
                    not: 'CONCLUIDA',
                },
            },
        });

        // Contar trabalhos concluídos
        const completedJobs = await prisma.work.count({
            where: {
                freelancerId: prestadorId,
                status: 'CONCLUIDA',
            },
        });

        return NextResponse.json(
            {
                openJobs,
                completedJobs,
            },
            { status: 200 }
        );
    } catch (err) {
        console.error('FREELANCER STATS ERROR:', err);
        return NextResponse.json(
            { error: 'Erro ao buscar estatísticas do freelancer' },
            { status: 500 }
        );
    }
}
