import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function PUT(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        if (!id || isNaN(Number(id))) {
            return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
        }

        const numericId = Number(id);
        const body = await req.json();

        const prestador = await prisma.prestador.findUnique({
            where: { id: numericId },
            include: { user: true },
        });

        if (!prestador) {
            return NextResponse.json(
                { error: 'Freelancer não encontrado' },
                { status: 404 }
            );
        }

        const updated = await prisma.prestador.update({
            where: { id: numericId },
            data: body,
            include: { user: true },
        });

        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error('Erro ao atualizar freelancer:', error);
        return NextResponse.json(
            { error: 'Erro interno ao atualizar freelancer' },
            { status: 500 }
        );
    }
}
