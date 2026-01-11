// app/api/works/freela/route.ts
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
        console.log('🔍 [WORKS FREELA] Buscando trabalhos para email:', email);

        // 1. Buscar o Prestador diretamente pelo email do usuário (relação por email)
        const prestador = await prisma.prestador.findFirst({
            where: {
                user: {
                    email: email,
                },
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        role: true,
                    },
                },
            },
        });

        console.log('👤 [WORKS FREELA] Prestador encontrado:', prestador ? { id: prestador.id, userId: prestador.userId, email: prestador.user.email } : 'NÃO ENCONTRADO');

        if (!prestador) {
            console.log('⚠️ [WORKS FREELA] Prestador não encontrado para o email:', email);
            return NextResponse.json(
                [],
                { status: 200 }
            );
        }

        const prestadorId = prestador.id;
        console.log('🔑 [WORKS FREELA] Prestador ID:', prestadorId);

        // 3. Buscar todos os trabalhos atribuídos a este prestador
        const works = await prisma.work.findMany({
            where: {
                freelancerId: prestadorId,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                images: true,
                checklistItems: {
                    orderBy: { order: 'asc' },
                },
                attachments: {
                    orderBy: { createdAt: 'desc' },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        console.log('📋 [WORKS FREELA] Trabalhos encontrados:', works.length);
        console.log('📋 [WORKS FREELA] IDs dos trabalhos:', works.map(w => ({ id: w.id, title: w.title, freelancerId: w.freelancerId })));

        // 4. Formatar os dados para retornar
        const formattedWorks = works.map((w) => ({
            id: w.id,
            title: w.title,
            client: w.client || w.user?.name || 'Cliente não identificado',
            dueDate: w.dueDate,
            urgency: w.urgency,
            difficulty: w.difficulty,
            status: w.status,
            details: w.details || '',
            technicalDescription: w.technicalDescription || '',
            observation: w.observation || '',
            description: w.description || '',
            location: w.location || '',
            createdAt: w.createdAt,
            userId: w.userId,
            freelancerId: w.freelancerId,
            clientUserId: w.user?.id || null,
            clientUserName: w.user?.name || null,
            clientUserEmail: w.user?.email || null,
            images: w.images || [],
            checklistItems: w.checklistItems || [],
            attachments: w.attachments || [],
        }));

        return NextResponse.json(formattedWorks, { status: 200 });
    } catch (err) {
        console.error('❌ [WORKS FREELA ERROR]:', err);
        return NextResponse.json(
            { error: 'Erro ao buscar trabalhos do freelancer' },
            { status: 500 }
        );
    }
}
