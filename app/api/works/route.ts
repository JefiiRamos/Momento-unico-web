import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const userIdParam = searchParams.get('userId');

        // Se userIdParam for fornecido, filtrar por ele
        // Caso contrário, retornar todos os trabalhos (para admin)
        const where = userIdParam ? { userId: Number(userIdParam) } : {};

        console.log('GET /api/works - userId:', userIdParam);

        const works = await prisma.work.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: {
                images: true, // 👈 traz as imagens
                checklistItems: {
                    orderBy: { order: 'asc' },
                },
                attachments: {
                    orderBy: { createdAt: 'desc' },
                },
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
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

        // Garantir que freelancerId seja um número ou null
        const freelancerId = data.freelancerId 
            ? (typeof data.freelancerId === 'string' ? Number(data.freelancerId) : data.freelancerId)
            : null;

        // Garantir que userId seja um número ou null
        const userId = data.userId 
            ? (typeof data.userId === 'string' ? Number(data.userId) : data.userId)
            : null;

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
                location: data.location,
                freelancerId: freelancerId,
                userId: userId,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                freelancer: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                },
            },
        });

        console.log('✅ Trabalho criado:', { 
            id: work.id, 
            title: work.title, 
            freelancerId: work.freelancerId,
            userId: work.userId 
        });

        return NextResponse.json(work, { status: 201 });
    } catch (error) {
        console.error('WORK POST ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao criar trabalho.' },
            { status: 500 }
        );
    }
}
