import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');

        const where = userId ? { userId: Number(userId) } : {};

        console.log('user id', userId);

        const works = await prisma.work.findMany({
            where, // se quiser filtrar por userId
            orderBy: { createdAt: 'desc' },
            include: {
                images: true, // 👈 traz as imagens
                freelancer: {
                    include: {
                        user: true,
                    },
                },
            },
        });

        return NextResponse.json(works, { status: 200 });
    } catch (error) {
        console.error('WORK GET ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao listar trabalhos.' },
            { status: 500 }
        );
    }
}

export async function POST(req: Request) {
    try {
        const data = await req.json();

        if (!data.title) {
            return NextResponse.json(
                { error: 'Título é obrigatório.' },
                { status: 400 }
            );
        }

        const work = await prisma.work.create({
            data: {
                title: data.title,
                client: data.client || 'Cliente Desconhecido',
                dueDate: data.dueDate || data.date || '01/01/2000',
                urgency: data.urgency || 'Baixa',
                difficulty: data.difficulty || 'Média',
                status: 'ABERTA',
                details: data.details,
                observation: data.observation,
                technicalDescription: data.technicalDescription,
                description: data.description,
                freelancerId: data.freelancerId ?? null,
            },
        });

        console.log(work);

        return NextResponse.json(work, { status: 201 });
    } catch (error) {
        console.error('WORK POST ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao criar trabalho.' },
            { status: 500 }
        );
    }
}
