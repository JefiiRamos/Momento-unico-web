import { PrismaClient, WorkStatus } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

// ✅ Interface ÚNICA
interface Params {
    params: {
        id: string;
    };
}

// ✅ Função para normalizar status corretamente
function normalizeStatus(status: string): WorkStatus | null {
    const normalized = status
        .toUpperCase()
        .normalize('NFD') // remove acentos
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ /g, '_'); // espaços viram _

    if (Object.values(WorkStatus).includes(normalized as WorkStatus)) {
        return normalized as WorkStatus;
    }

    return null;
}

// ----------------------------------------------------------------------
// ✅ GET
// ----------------------------------------------------------------------
export async function GET(
    _req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const workId = Number(params.id);

        console.log('entrei aqui 2');

        const work = await prisma.work.findUnique({
            where: { id: workId },
            include: {
                images: true, // 👈 aqui também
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
        const workId = Number(params.id);
        if (isNaN(workId)) {
            return NextResponse.json(
                { message: 'ID inválido.' },
                { status: 400 }
            );
        }

        const body = await request.json();

        const dataToUpdate: any = {
            title: body.title,
            client: body.client,
            dueDate: body.date || body.dueDate,
            urgency: body.urgency,
            difficulty: body.difficulty,
            details: body.details,
            technicalDescription: body.technicalDescription,
            observation: body.observation,
            description: body.description,
            freelancerId: body.freelancerId ?? null,
        };

        // ✅ Converte status corretamente
        if (body.status) {
            const normalized = normalizeStatus(body.status);
            if (normalized) {
                dataToUpdate.status = normalized;
            }
        }

        const updatedWork = await prisma.work.update({
            where: { id: workId },
            data: dataToUpdate,
        });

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
            { message: 'Erro ao atualizar trabalho.' },
            { status: 500 }
        );
    }
}

// ----------------------------------------------------------------------
// ✅ DELETE
// ----------------------------------------------------------------------
export async function DELETE(request: NextRequest, { params }: Params) {
    try {
        const workId = Number(params.id);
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
