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

        // Buscar todos os trabalhos atribuídos a este prestador com suas checklists
        const works = await prisma.work.findMany({
            where: {
                freelancerId: prestadorId,
            },
            include: {
                checklistItems: {
                    orderBy: { order: 'asc' },
                },
            },
        });

        // Filtrar apenas checklists não completadas e formatar com informações do trabalho
        const pendingChecklists = works.flatMap((work) =>
            work.checklistItems
                .filter((item) => !item.completed)
                .map((item) => ({
                    id: item.id,
                    text: item.text,
                    completed: item.completed,
                    workId: work.id,
                    workTitle: work.title,
                    order: item.order,
                }))
        );

        return NextResponse.json(pendingChecklists, { status: 200 });
    } catch (err) {
        console.error('❌ [FREELA CHECKLISTS ERROR]:', err);
        return NextResponse.json(
            { error: 'Erro ao buscar checklists' },
            { status: 500 }
        );
    }
}
