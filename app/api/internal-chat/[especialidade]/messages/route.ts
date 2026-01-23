import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { bucket } from '@/lib/firebase-admin';

// GET - Buscar mensagens de um chat
export async function GET(
    req: Request,
    { params }: { params: Promise<{ especialidade: string }> }
) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
        }

        const { especialidade } = await params;
        const { searchParams } = new URL(req.url);
        const limit = parseInt(searchParams.get('limit') || '50', 10);
        const cursor = searchParams.get('cursor');

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            include: { prestador: true },
        });

        if (!user) {
            return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
        }

        // Verificar permissão
        if (user.role !== 'ADMIN' && (user.role !== 'PRESTADOR' || user.prestador?.especialidade !== especialidade)) {
            return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
        }

        // Buscar ou criar o chat
        let chat = await prisma.internalChat.findUnique({
            where: { especialidade: especialidade as any },
        });

        if (!chat) {
            chat = await prisma.internalChat.create({
                data: {
                    especialidade: especialidade as any,
                },
            });
        }

        // Buscar mensagens
        const where: any = { chatId: chat.id };
        
        if (cursor) {
            // Se tem cursor, busca apenas mensagens mais recentes que o cursor
            where.createdAt = { gt: new Date(cursor) };
            // Ordenar por data crescente para novas mensagens
            const newMessages = await prisma.internalMessage.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: true,
                            role: true,
                        },
                    },
                },
                orderBy: { createdAt: 'asc' },
            });

            return NextResponse.json({
                messages: newMessages,
                hasMore: false,
            });
        } else {
            // Primeira carga: busca as últimas mensagens
            const messages = await prisma.internalMessage.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: true,
                            role: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
                take: limit,
            });

            return NextResponse.json({
                messages: messages.reverse(), // Reverter para ordem cronológica
                cursor: messages.length > 0 ? messages[messages.length - 1].createdAt.toISOString() : null,
            });
        }
    } catch (error) {
        console.error('Erro ao buscar mensagens:', error);
        return NextResponse.json(
            { error: 'Erro ao carregar mensagens' },
            { status: 500 }
        );
    }
}

// POST - Enviar mensagem
export async function POST(
    req: Request,
    { params }: { params: Promise<{ especialidade: string }> }
) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
        }

        const { especialidade } = await params;
        const body = await req.json();
        const { content, fileUrl, fileName, fileType } = body;

        if (!content && !fileUrl) {
            return NextResponse.json(
                { error: 'Conteúdo ou arquivo é obrigatório' },
                { status: 400 }
            );
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            include: { prestador: true },
        });

        if (!user) {
            return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
        }

        // Verificar permissão
        if (user.role !== 'ADMIN' && (user.role !== 'PRESTADOR' || user.prestador?.especialidade !== especialidade)) {
            return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
        }

        // Buscar ou criar o chat
        let chat = await prisma.internalChat.findUnique({
            where: { especialidade: especialidade as any },
        });

        if (!chat) {
            chat = await prisma.internalChat.create({
                data: {
                    especialidade: especialidade as any,
                },
            });
        }

        // Criar mensagem
        const message = await prisma.internalMessage.create({
            data: {
                chatId: chat.id,
                userId: user.id,
                content: content || '',
                fileUrl: fileUrl || null,
                fileName: fileName || null,
                fileType: fileType || null,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        avatar: true,
                        role: true,
                    },
                },
            },
        });

        return NextResponse.json(message, { status: 201 });
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        return NextResponse.json(
            { error: 'Erro ao enviar mensagem' },
            { status: 500 }
        );
    }
}
