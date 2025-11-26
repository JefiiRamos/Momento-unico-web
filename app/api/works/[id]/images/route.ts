import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../lib/prisma';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> } // mesmo padrão do upload
) {
    try {
        const { id } = await context.params;
        const workId = Number(id);

        if (!workId || Number.isNaN(workId)) {
            return NextResponse.json(
                { error: 'ID de trabalho inválido' },
                { status: 400 }
            );
        }

        const images = await prisma.workImage.findMany({
            where: { workId },
            orderBy: { id: 'asc' },
        });

        return NextResponse.json(images, { status: 200 });
    } catch (error) {
        console.error('WORK IMAGES GET ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar imagens.' },
            { status: 500 }
        );
    }
}
