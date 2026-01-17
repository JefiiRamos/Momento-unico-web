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

        // Verifica o status da conexão antes de buscar chats
        const connectionStatus = await wppConnectClient.getConnectionStatus(sessionName);
        
        // Log para debug
        if (process.env.NODE_ENV === 'development') {
            console.log('[API Chats] Status da conexão:', {
                connectionState: connectionStatus.connectionState,
                status: connectionStatus.status,
                message: connectionStatus.message,
            });
        }
        
        // Se não estiver conectado, retorna erro informativo
        if (connectionStatus.connectionState !== 'CONNECTED') {
            return NextResponse.json({
                chats: [],
                message: connectionStatus.message || 'WhatsApp não está conectado. Conecte primeiro na página de configuração.',
                error: 'NOT_CONNECTED',
            });
        }

        // Busca chats do wppconnect usando a sessão do usuário
        const chatsResponse = await wppConnectClient.getAllChats(sessionName);

        // Log para debug (apenas em desenvolvimento)
        if (process.env.NODE_ENV === 'development') {
            console.log('[API Chats] Resposta do WPPConnect:', {
                status: chatsResponse.status,
                chatsCount: chatsResponse.chats?.length || 0,
                message: chatsResponse.message,
            });
        }

        // Verifica se a resposta tem chats (mesmo que status seja false, pode ter chats)
        if (chatsResponse.chats && Array.isArray(chatsResponse.chats) && chatsResponse.chats.length > 0) {
            // Mapeia os chats do formato wppconnect para o formato esperado pelo frontend
            // Busca a última mensagem para chats que não têm lastMessage disponível
            const formattedChatsPromises = chatsResponse.chats.map(async (chat: any, index: number) => {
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

                // Extrai última mensagem - tenta múltiplos campos e estruturas
                // chat.lastMessage pode ser um objeto, string, ou pode estar em chat.msgs
                let lastMsgObj: any = null;
                let lastMessageString = '';
                
                // Tenta extrair lastMessage como objeto
                if (chat.lastMessage && typeof chat.lastMessage === 'object' && chat.lastMessage !== null) {
                    lastMsgObj = chat.lastMessage;
                } 
                // Tenta usar a primeira mensagem do array msgs
                else if (chat.msgs && Array.isArray(chat.msgs) && chat.msgs.length > 0) {
                    lastMsgObj = chat.msgs[0];
                }
                // Se lastMessage é string direta
                else if (typeof chat.lastMessage === 'string') {
                    lastMessageString = chat.lastMessage;
                }
                
                // Extrai tipo e conteúdo da mensagem
                const msgType = lastMsgObj?.type || 
                               lastMsgObj?.message?.type || 
                               lastMsgObj?.msgType ||
                               '';
                
                const lastMessageBody = lastMsgObj?.body || 
                                       lastMsgObj?.caption || 
                                       lastMsgObj?.text ||
                                       lastMsgObj?.content ||
                                       lastMsgObj?.message?.body ||
                                       lastMsgObj?.message?.caption ||
                                       lastMsgObj?.message?.text ||
                                       lastMsgObj?.message?.content ||
                                       lastMessageString ||
                                       '';

                // Detecta tipo da última mensagem
                let lastMessageType: 'text' | 'file' | 'audio' | 'image' | undefined = undefined;
                let lastMessageFilename: string | undefined = undefined;
                let lastMessageAudioDuration: number | undefined = undefined;

                // Verifica se há mídia mesmo sem texto (hasMedia, mimetype, etc)
                const hasMedia = lastMsgObj?.hasMedia || 
                                lastMsgObj?.mimetype || 
                                lastMsgObj?.mediaUrl ||
                                lastMsgObj?.message?.hasMedia ||
                                lastMsgObj?.message?.mimetype;
                
                const mimeType = lastMsgObj?.mimetype || 
                                lastMsgObj?.message?.mimetype || 
                                lastMsgObj?.document?.mimetype ||
                                lastMsgObj?.video?.mimetype ||
                                lastMsgObj?.audio?.mimetype ||
                                lastMsgObj?.image?.mimetype ||
                                '';

                if (msgType === 'document' || msgType === 'video' || 
                    (msgType === 'image' && mimeType.startsWith('application/'))) {
                    lastMessageType = 'file';
                    lastMessageFilename = lastMsgObj?.filename || 
                                        lastMsgObj?.document?.filename || 
                                        lastMsgObj?.media?.filename ||
                                        lastMsgObj?.message?.filename ||
                                        'Arquivo';
                } else if (msgType === 'ptt' || msgType === 'audio') {
                    lastMessageType = 'audio';
                    lastMessageAudioDuration = lastMsgObj?.seconds || 
                                              lastMsgObj?.duration || 
                                              lastMsgObj?.audio?.seconds ||
                                              lastMsgObj?.message?.seconds ||
                                              undefined;
                } else if (msgType === 'image' || msgType === 'sticker') {
                    lastMessageType = 'image';
                } else if (hasMedia) {
                    // Se tem mídia mas não foi detectado o tipo acima, tenta detectar pelo mimetype
                    if (mimeType.startsWith('image/')) {
                        lastMessageType = 'image';
                    } else if (mimeType.startsWith('video/') || mimeType.startsWith('audio/') || mimeType.startsWith('application/')) {
                        lastMessageType = 'file';
                        lastMessageFilename = lastMsgObj?.filename || 
                                            lastMsgObj?.document?.filename || 
                                            lastMsgObj?.media?.filename ||
                                            lastMsgObj?.message?.filename ||
                                            'Arquivo';
                    }
                }
                
                // Se tem conteúdo de texto, marca como texto (mesmo que não tenha tipo definido)
                if (!lastMessageType && lastMessageBody && lastMessageBody.trim() !== '') {
                    lastMessageType = 'text';
                }

                // Extrai timestamp da última mensagem
                const lastMessageTime = lastMsgObj?.timestamp 
                    ? new Date(lastMsgObj.timestamp * 1000) 
                    : (lastMsgObj?.t || lastMsgObj?.message?.timestamp 
                        ? new Date((lastMsgObj.t || lastMsgObj.message.timestamp) * 1000)
                        : (chat.timestamp ? new Date(chat.timestamp * 1000) : undefined));

                // SEMPRE busca a última mensagem via API para garantir que está atualizada
                // Isso garante que sempre temos a mensagem mais recente e atualizada
                let finalLastMessage = lastMessageBody.trim();
                let finalLastMessageType = lastMessageType || (finalLastMessage ? 'text' : undefined);
                let finalLastMessageFilename = lastMessageFilename;
                let finalLastMessageAudioDuration = lastMessageAudioDuration;
                let finalLastMessageTime = lastMessageTime;
                
                // Busca a última mensagem via API para garantir que está atualizada
                if (chatId) {
                    try {
                        // Busca algumas mensagens recentes (amount=5) para garantir que pegamos a mais recente
                        const historyResponse = await wppConnectClient.getChatHistory(chatId, 5, sessionName);
                        
                        if (historyResponse.status && historyResponse.messages && historyResponse.messages.length > 0) {
                            // Ordena mensagens por timestamp (mais recente primeiro)
                            const sortedMessages = [...historyResponse.messages].sort((a, b) => {
                                const timestampA = a.timestamp || a.t || 0;
                                const timestampB = b.timestamp || b.t || 0;
                                return timestampB - timestampA; // Descendente (mais recente primeiro)
                            });
                            
                            // Pega a primeira mensagem (a mais recente após ordenação)
                            const lastMsg = sortedMessages[0];
                            
                            // Extrai informações da última mensagem
                            const msgBody = lastMsg.body || lastMsg.caption || lastMsg.text || '';
                            const msgType = lastMsg.type || '';
                            const msgMimeType = lastMsg.mimetype || lastMsg.document?.mimetype || lastMsg.video?.mimetype || lastMsg.audio?.mimetype || lastMsg.image?.mimetype || '';
                            
                            // SEMPRE atualiza com a última mensagem encontrada (sobrescreve dados do chat)
                            if (msgBody.trim()) {
                                finalLastMessage = msgBody.trim();
                            }
                            
                            // Detecta tipo da mensagem
                            if (msgType === 'document' || msgType === 'video' || 
                                (msgType === 'image' && msgMimeType.startsWith('application/'))) {
                                finalLastMessageType = 'file';
                                finalLastMessageFilename = lastMsg.filename || lastMsg.document?.filename || lastMsg.media?.filename || 'Arquivo';
                            } else if (msgType === 'ptt' || msgType === 'audio') {
                                finalLastMessageType = 'audio';
                                finalLastMessageAudioDuration = lastMsg.seconds || lastMsg.duration || lastMsg.audio?.seconds || undefined;
                            } else if (msgType === 'image' || msgType === 'sticker') {
                                finalLastMessageType = 'image';
                            } else if (msgMimeType.startsWith('image/')) {
                                finalLastMessageType = 'image';
                            } else if (msgMimeType.startsWith('video/') || msgMimeType.startsWith('audio/') || msgMimeType.startsWith('application/')) {
                                finalLastMessageType = 'file';
                                finalLastMessageFilename = lastMsg.filename || lastMsg.document?.filename || lastMsg.media?.filename || 'Arquivo';
                            } else if (msgBody.trim()) {
                                finalLastMessageType = 'text';
                            }
                            
                            // Atualiza timestamp com o da mensagem mais recente
                            if (lastMsg.timestamp) {
                                finalLastMessageTime = new Date(lastMsg.timestamp * 1000);
                            } else if (lastMsg.t) {
                                finalLastMessageTime = new Date(lastMsg.t * 1000);
                            }
                        }
                    } catch (error) {
                        // Se falhar ao buscar, mantém os dados do objeto do chat (fallback)
                        // Não loga para evitar spam, mas mantém os dados originais
                    }
                }
                
                return {
                    id: chatId, // ID completo do chat (ex: 5511999999999@c.us)
                    participantId: chatId, // Mesmo ID para compatibilidade
                    participantName: chatName,
                    participantRole: chat.isGroup ? 'GROUP' : 'CLIENTE',
                    lastMessage: finalLastMessage || undefined,
                    lastMessageType: finalLastMessageType,
                    lastMessageFilename: finalLastMessageFilename,
                    lastMessageAudioDuration: finalLastMessageAudioDuration,
                    lastMessageTime: finalLastMessageTime,
                    unreadCount: chat.unreadCount || 0,
                    avatar: avatar,
                    archived: chat.archive || chat.archived || false, // Indica se o chat está arquivado
                };
            });

            // Aguarda todas as buscas de última mensagem concluírem
            const formattedChats = await Promise.all(formattedChatsPromises);

            return NextResponse.json({
                chats: formattedChats,
            });
        } else {
            // Log para debug quando não há chats
            if (process.env.NODE_ENV === 'development') {
                console.log('[API Chats] Nenhum chat encontrado:', {
                    status: chatsResponse.status,
                    message: chatsResponse.message,
                    chatsResponse: chatsResponse,
                });
            }
            
            // Detecta se é erro de endpoint não encontrado (404)
            const isEndpointError = chatsResponse.message?.includes('Cannot GET') || 
                                   chatsResponse.message?.includes('Endpoint não encontrado') ||
                                   chatsResponse.message?.includes('<!DOCTYPE html>');
            
            const errorMessage = isEndpointError
                ? 'O servidor WPPConnect não possui os endpoints necessários. Verifique se está usando o arquivo completo examples/rest/index.js. Consulte SERVIDOR-PRODUCAO.md para instruções.'
                : (chatsResponse.message || 'Nenhuma conversa encontrada');
            
            return NextResponse.json({
                chats: [],
                message: errorMessage,
                error: isEndpointError ? 'ENDPOINT_NOT_FOUND' : undefined,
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
