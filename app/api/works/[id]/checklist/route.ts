import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const workId = Number(id);

        if (!workId || Number.isNaN(workId)) {
            return NextResponse.json(
                { error: 'ID de trabalho inválido' },
                { status: 400 }
            );
        }

        const items = await prisma.checklistItem.findMany({
            where: { workId },
            orderBy: { order: 'asc' },
        });

        return NextResponse.json(items, { status: 200 });
    } catch (error) {
        console.error('CHECKLIST GET ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar checklist.' },
            { status: 500 }
        );
    }
}

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const workId = Number(id);

        if (!workId || Number.isNaN(workId)) {
            return NextResponse.json(
                { error: 'ID de trabalho inválido' },
                { status: 400 }
            );
        }

        const body = await req.json();
        const { text, order } = body;

        if (!text || !text.trim()) {
            return NextResponse.json(
                { error: 'Texto do item é obrigatório' },
                { status: 400 }
            );
        }

        const item = await prisma.checklistItem.create({
            data: {
                workId,
                text: text.trim(),
                order: order ?? 0,
            },
        });

        return NextResponse.json(item, { status: 201 });
    } catch (error) {
        console.error('CHECKLIST POST ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao criar item do checklist.' },
            { status: 500 }
        );
    }
}

export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const workId = Number(id);

        const body = await req.json();
        const { items } = body; // Array de items: [{ id, text, completed, order }]

        if (!Array.isArray(items)) {
            return NextResponse.json(
                { error: 'Items deve ser um array' },
                { status: 400 }
            );
        }

        // Atualizar ou criar items
        const operations = items.map((item: any, index: number) => {
            if (item.id) {
                // Atualizar item existente
                return prisma.checklistItem.update({
                    where: { id: item.id },
                    data: {
                        text: item.text,
                        completed: item.completed ?? false,
                        order: item.order ?? index,
                    },
                });
            } else {
                // Criar novo item
                return prisma.checklistItem.create({
                    data: {
                        workId,
                        text: item.text,
                        completed: item.completed ?? false,
                        order: item.order ?? index,
                    },
                });
            }
        });

        await Promise.all(operations);

        // Buscar items atualizados
        const updatedItems = await prisma.checklistItem.findMany({
            where: { workId },
            orderBy: { order: 'asc' },
        });

        return NextResponse.json(updatedItems, { status: 200 });
    } catch (error) {
        console.error('CHECKLIST PUT ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao atualizar checklist.' },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { searchParams } = new URL(req.url);
        const itemId = searchParams.get('itemId');

        if (!itemId) {
            return NextResponse.json(
                { error: 'ID do item é obrigatório' },
                { status: 400 }
            );
        }

        await prisma.checklistItem.delete({
            where: { id: Number(itemId) },
        });

        return NextResponse.json({ success: true }, { status: 200 });
    } catch (error) {
        console.error('CHECKLIST DELETE ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao deletar item do checklist.' },
            { status: 500 }
        );
    }
}
