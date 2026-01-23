import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// GET - Listar chats disponíveis para o usuário
export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            include: { prestador: true },
        });

        if (!user) {
            return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
        }

        // Admin vê todos os chats, freelancer vê apenas o seu
        let especialidades: string[] = [];

        if (user.role === 'ADMIN') {
            // Admin vê todos os grupos
            especialidades = [
                'FOTOGRAFO',
                'EDITOR_FOTO',
                'EDITOR_VIDEO',
                'VIDEO_MAKER',
                'DRONE_OPERADOR',
                'DESIGNER_GRAFICO',
                'PRODUTOR_AUDIOVISUAL',
                'OUTRO',
            ];
        } else if (user.role === 'PRESTADOR' && user.prestador?.especialidade) {
            // Freelancer vê apenas o grupo da sua especialidade
            especialidades = [user.prestador.especialidade];
        } else {
            // Cliente não tem acesso ao chat interno - retornar array vazio ao invés de erro
            // Isso permite que o link apareça mas não mostre nenhum chat
            return NextResponse.json([]);
        }

        // Buscar ou criar chats para cada especialidade
        const chats = await Promise.all(
            especialidades.map(async (especialidade) => {
                let chat = await prisma.internalChat.findUnique({
                    where: { especialidade: especialidade as any },
                    include: {
                        messages: {
                            take: 1,
                            orderBy: { createdAt: 'desc' },
                            include: {
                                user: {
                                    select: {
                                        id: true,
                                        name: true,
                                        avatar: true,
                                    },
                                },
                            },
                        },
                    },
                });

                // Se não existe, cria o chat
                if (!chat) {
                    chat = await prisma.internalChat.create({
                        data: {
                            especialidade: especialidade as any,
                        },
                        include: {
                            messages: {
                                take: 1,
                                orderBy: { createdAt: 'desc' },
                                include: {
                                    user: {
                                        select: {
                                            id: true,
                                            name: true,
                                            avatar: true,
                                        },
                                    },
                                },
                            },
                        },
                    });
                }

                return {
                    id: chat.id,
                    especialidade: chat.especialidade,
                    lastMessage: chat.messages[0] || null,
                    createdAt: chat.createdAt,
                };
            })
        );

        return NextResponse.json(chats);
    } catch (error) {
        console.error('Erro ao listar chats internos:', error);
        return NextResponse.json(
            { error: 'Erro ao carregar chats internos' },
            { status: 500 }
        );
    }
}
