import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { getServerSession } from 'next-auth';
import { wppConnectClient } from '@/lib/wppconnect-client';
import { getCurrentUserSessionName } from '@/lib/whatsapp-session-helper';

export async function GET() {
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

        // Busca chats do wppconnect usando a sessão do usuário
        const chatsResponse = await wppConnectClient.getAllChats(sessionName);

        if (chatsResponse.status && chatsResponse.chats) {
            // Mapeia os chats do formato wppconnect para o formato esperado pelo frontend
            const formattedChats = chatsResponse.chats.map((chat: any, index: number) => {
                // Extrai o ID do chat
                let chatId = '';
                if (typeof chat.id === 'object') {
                    chatId = chat.id._serialized || chat.id.id || '';
                } else if (typeof chat.id === 'string') {
                    chatId = chat.id;
                } else {
                    chatId = `chat-${index}`;
                }

                // Extrai o nome do chat
                const chatName = 
                    chat.contact?.name || 
                    chat.contact?.pushname || 
                    chat.name || 
                    (chat.isGroup && chat.groupMetadata?.subject) ||
                    chatId.split('@')[0] || 
                    'Desconhecido';

                // Extrai foto de perfil
                const avatar = 
                    chat.profilePicUrl || 
                    chat.contact?.profilePicUrl || 
                    (chat.isGroup && chat.groupMetadata?.pic) ||
                    undefined;

                // Extrai última mensagem - tenta múltiplos campos
                const lastMessage = chat.lastMessage?.body || 
                                   chat.lastMessage?.caption || 
                                   chat.lastMessage?.text ||
                                   chat.lastMessage?.content ||
                                   chat.lastMessage?.message?.body ||
                                   chat.lastMessage?.message?.caption ||
                                   chat.lastMessage?.message?.text ||
                                   chat.msgs?.[0]?.body ||
                                   chat.msgs?.[0]?.caption ||
                                   chat.msgs?.[0]?.text ||
                                   '';

                // Extrai timestamp da última mensagem
                const lastMessageTime = chat.lastMessage?.timestamp 
                    ? new Date(chat.lastMessage.timestamp * 1000) 
                    : (chat.lastMessage?.t || chat.lastMessage?.message?.timestamp 
                        ? new Date((chat.lastMessage.t || chat.lastMessage.message.timestamp) * 1000)
                        : (chat.timestamp ? new Date(chat.timestamp * 1000) : undefined));

                return {
                    id: chatId, // ID completo do chat (ex: 5511999999999@c.us)
                    participantId: chatId, // Mesmo ID para compatibilidade
                    participantName: chatName,
                    participantRole: chat.isGroup ? 'GROUP' : 'CLIENTE',
                    lastMessage: lastMessage,
                    lastMessageTime: lastMessageTime,
                    unreadCount: chat.unreadCount || 0,
                    avatar: avatar,
                    archived: chat.archive || chat.archived || false, // Indica se o chat está arquivado
                };
            });

            return NextResponse.json({
                chats: formattedChats,
            });
        } else {
            return NextResponse.json({
                chats: [],
                message: chatsResponse.message || 'Nenhuma conversa encontrada',
            });
        }
    } catch (error) {
        // Não loga erros conhecidos do WPPConnect para evitar spam no console
        const errorMessage = error instanceof Error ? error.message : 'Erro ao buscar conversas';
        const shouldLog = !errorMessage.includes('WPPConnect') && !errorMessage.includes('timeout');
        
        if (shouldLog) {
            console.error('Erro ao buscar conversas:', error);
        }
        
        return NextResponse.json(
            { 
                chats: [],
                error: errorMessage,
                message: 'Erro ao buscar conversas. Tente novamente mais tarde.',
            },
            { status: 500 }
        );
    }
}
