import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { getServerSession } from 'next-auth';
import { wppConnectClient } from '@/lib/wppconnect-client';
import { getCurrentUserSessionName } from '@/lib/whatsapp-session-helper';

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        // Obtém o nome da sessão do usuário logado
        const sessionName = await getCurrentUserSessionName();
        
        if (!sessionName) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        const { searchParams } = new URL(req.url);
        const chatId = searchParams.get('chatId');
        const amount = parseInt(searchParams.get('amount') || '50');

        if (!chatId) {
            return NextResponse.json(
                { error: 'chatId é obrigatório' },
                { status: 400 }
            );
        }

        const history = await wppConnectClient.getChatHistory(chatId, amount, sessionName);

        if (history.status && history.messages) {
            return NextResponse.json({
                messages: history.messages,
            });
        } else {
            return NextResponse.json(
                { error: history.message || 'Erro ao buscar mensagens' },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error('Erro ao buscar mensagens:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao buscar mensagens' },
            { status: 500 }
        );
    }
}

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        // Obtém o nome da sessão do usuário logado
        const sessionName = await getCurrentUserSessionName();
        
        if (!sessionName) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        const body = await req.json();
        const { chatId, phoneNumber, message, type, fileUrl, filename, caption } = body;

        // Aceita chatId ou phoneNumber (compatibilidade)
        const targetId = chatId || phoneNumber;
        
        if (!targetId) {
            return NextResponse.json(
                { error: 'chatId ou phoneNumber é obrigatório' },
                { status: 400 }
            );
        }

        let result;

        // Envia baseado no tipo de mensagem
        if (type === 'image' && fileUrl) {
            // Envia imagem
            if (!fileUrl) {
                return NextResponse.json(
                    { error: 'fileUrl é obrigatório para envio de imagem' },
                    { status: 400 }
                );
            }
            result = await wppConnectClient.sendImage(
                targetId,
                fileUrl,
                filename || 'imagem.jpg',
                caption || message || '',
                sessionName
            );
        } else if (type === 'file' && fileUrl) {
            // Envia arquivo/documento
            if (!fileUrl) {
                return NextResponse.json(
                    { error: 'fileUrl é obrigatório para envio de arquivo' },
                    { status: 400 }
                );
            }
            result = await wppConnectClient.sendFile(
                targetId,
                fileUrl,
                filename || 'documento.pdf',
                caption || message || '',
                sessionName
            );
        } else {
            // Envia texto simples
            if (!message) {
                return NextResponse.json(
                    { error: 'message é obrigatório para envio de texto' },
                    { status: 400 }
                );
            }
            result = await wppConnectClient.sendMessage(targetId, message, sessionName);
        }

        if (result.status) {
            return NextResponse.json({
                success: true,
                messageId: result.message,
            });
        } else {
            return NextResponse.json(
                { error: result.message || 'Erro ao enviar mensagem' },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao enviar mensagem' },
            { status: 500 }
        );
    }
}
