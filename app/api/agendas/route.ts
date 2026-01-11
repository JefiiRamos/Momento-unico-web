import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(req.url);
        const startDate = searchParams.get('startDate');
        const endDate = searchParams.get('endDate');
        const status = searchParams.get('status');
        const title = searchParams.get('title');

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            include: { prestador: true },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        // Para freelancers, buscamos agendas baseadas nos trabalhos
        // Por enquanto, retornamos trabalhos com datas como agendas
        const where: any = {};
        
        if (user.role === 'PRESTADOR' && user.prestador) {
            where.freelancerId = user.prestador.id;
        } else {
            where.userId = user.id;
        }

        if (startDate && endDate) {
            // Para trabalhos, usamos dueDate que é string
            // Vamos converter e filtrar
        }

        const works = await prisma.work.findMany({
            where,
            include: {
                user: true,
            },
            orderBy: { createdAt: 'desc' },
        });

        // Transformar works em agendas para exibição
        const agendas = works.map((work) => ({
            id: work.id,
            title: work.title,
            date: work.dueDate || work.createdAt,
            notes: work.details || work.description,
            status: work.status,
        }));

        // Aplicar filtros
        let filteredAgendas = agendas;
        
        if (status && status !== 'Todas') {
            filteredAgendas = filteredAgendas.filter((agenda) => agenda.status === status);
        }
        
        if (title) {
            filteredAgendas = filteredAgendas.filter((agenda) =>
                agenda.title.toLowerCase().includes(title.toLowerCase())
            );
        }

        return NextResponse.json(filteredAgendas, { status: 200 });
    } catch (err) {
        console.error('AGENDAS GET ERROR:', err);
        return NextResponse.json(
            { error: 'Erro ao buscar agendas' },
            { status: 500 }
        );
    }
}
