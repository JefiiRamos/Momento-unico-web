import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const body = await req.json();
        const { messageIds } = body;

        if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
            return NextResponse.json(
                { images: [] },
                { status: 200 }
            );
        }

        // Busca todas as imagens do banco de dados
        const chatFiles = await prisma.chatFile.findMany({
            where: {
                messageId: {
                    in: messageIds,
                },
                mimeType: {
                    startsWith: 'image/',
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        // Retorna as imagens encontradas
        const images = chatFiles.map(file => ({
            messageId: file.messageId,
            fileUrl: file.fileUrl,
            filename: file.filename,
            mimeType: file.mimeType,
        }));

        return NextResponse.json({ images });
    } catch (error) {
        console.error('Erro ao buscar imagens do banco:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao buscar imagens' },
            { status: 500 }
        );
    }
}
