import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { getServerSession } from 'next-auth';
import { getCurrentUserId } from '@/lib/whatsapp-session-helper';
import { bucket } from '@/lib/firebase-admin';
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
        const { messageId, base64, mimeType, filename, chatId } = body;

        if (!messageId || !base64) {
            return NextResponse.json(
                { error: 'messageId e base64 são obrigatórios' },
                { status: 400 }
            );
        }

        // Verifica se já existe no banco
        const existingFile = await prisma.chatFile.findFirst({
            where: {
                messageId: messageId,
                mimeType: {
                    startsWith: 'image/',
                },
            },
        });

        if (existingFile && existingFile.fileUrl) {
            // Se já existe, retorna a URL existente
            return NextResponse.json({
                fileUrl: existingFile.fileUrl,
                filename: existingFile.filename,
                mimeType: existingFile.mimeType,
            });
        }

        // Converte base64 para buffer
        const buffer = Buffer.from(base64, 'base64');

        // Detecta extensão do mimeType
        const ext = mimeType?.includes('jpeg') ? 'jpg' : 
                   mimeType?.includes('png') ? 'png' :
                   mimeType?.includes('gif') ? 'gif' :
                   mimeType?.includes('webp') ? 'webp' : 'jpg';

        // Gera nome único para o arquivo
        const storagePath = `whatsapp-images/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

        // Faz upload para Firebase Storage
        const gcsFile = bucket.file(storagePath);
        await gcsFile.save(buffer, {
            contentType: mimeType || 'image/jpeg',
            public: true,
            resumable: false,
        });

        // Obtém URL pública
        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

        // Obtém userId
        const userId = await getCurrentUserId();
        
        // Usa o chatId passado ou tenta extrair do messageId
        let finalChatId = chatId || 'unknown';
        
        // Se não foi passado, tenta extrair do messageId
        if (finalChatId === 'unknown') {
            // Formato do messageId pode ser: true_202894976503927@lid_3EB048AE474DB47B47B694_out
            if (messageId.includes('@')) {
                const parts = messageId.split('@');
                if (parts.length > 0) {
                    const beforeAt = parts[0];
                    finalChatId = beforeAt.replace(/^true_/, '').replace(/^false_/, '');
                }
            } else if (messageId.includes('_')) {
                const parts = messageId.split('_');
                if (parts.length > 1) {
                    finalChatId = parts[0];
                }
            }
            
            // Se ainda não conseguiu, tenta buscar do banco
            if (finalChatId === 'unknown') {
                try {
                    const existingMessage = await prisma.chatFile.findFirst({
                        where: {
                            messageId: {
                                contains: messageId.substring(0, 20),
                            },
                        },
                        select: {
                            chatId: true,
                        },
                    });
                    if (existingMessage) {
                        finalChatId = existingMessage.chatId;
                    }
                } catch (e) {
                    // Ignora erro
                }
            }
        }

        // Salva no banco de dados
        try {
            await prisma.chatFile.create({
                data: {
                    userId: userId || 0,
                    chatId: finalChatId,
                    messageId: messageId,
                    fileUrl: publicUrl,
                    filename: filename || 'imagem.jpg',
                    mimeType: mimeType || 'image/jpeg',
                    fileSize: buffer.length,
                },
            });

            console.log('✅ Imagem salva no banco com sucesso:', publicUrl);
        } catch (dbError) {
            console.error('❌ Erro ao salvar imagem no banco:', dbError);
            // Mesmo se falhar ao salvar no banco, retorna a URL do Firebase
        }

        return NextResponse.json({
            fileUrl: publicUrl,
            filename: filename || 'imagem.jpg',
            mimeType: mimeType || 'image/jpeg',
        });
    } catch (error) {
        console.error('Erro ao salvar imagem:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao salvar imagem' },
            { status: 500 }
        );
    }
}
