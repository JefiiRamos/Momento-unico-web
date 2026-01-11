'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Search, Send, Phone, Video, MoreVertical, Camera, Paperclip, Smile, Archive, Inbox } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import Sidebar from '../sidebar/page';
import Sidebarclient from '../sidebarclient/page';
import Sidebarfreela from '../sidebarfreela/page';
import { toast } from 'react-toastify';

type Message = {
    id: string | number;
    text: string;
    senderId: number;
    senderName: string;
    senderRole: string;
    timestamp: Date;
    isRead: boolean;
};

type Conversation = {
    id: string; // ID do chat (ex: 5511999999999@c.us)
    participantId: string; // ID do participante
    participantName: string;
    participantRole: string;
    lastMessage?: string;
    lastMessageTime?: Date;
    unreadCount: number;
    avatar?: string;
    archived?: boolean; // Indica se o chat está arquivado
};

export default function ChatPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messageText, setMessageText] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [showArchived, setShowArchived] = useState(false); // Controla exibição de arquivados
    const [uploadingFile, setUploadingFile] = useState(false); // Controla upload de arquivo
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            router.push('/sigin');
            return;
        }

        loadConversations();
    }, [status, session, router]);

    useEffect(() => {
        if (selectedConversation && conversations.length > 0) {
            loadMessages(selectedConversation);
        }
    }, [selectedConversation, conversations]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const loadConversations = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/whatsapp/chats');
            if (res.ok) {
                const data = await res.json();
                setConversations(data.chats || []);
            } else {
                setConversations([]);
            }
        } catch (error) {
            console.error('Erro ao carregar conversas:', error);
            setConversations([]);
        } finally {
            setLoading(false);
        }
    };

    // Filtra conversas baseado na busca e status de arquivado
    const filteredConversations = conversations.filter((conv) => {
        const matchesSearch = searchQuery.trim() === '' || 
            conv.participantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            conv.lastMessage?.toLowerCase().includes(searchQuery.toLowerCase());
        
        // Se showArchived é true, mostra apenas arquivados; se false, mostra apenas não arquivados
        const matchesArchiveFilter = showArchived ? conv.archived === true : conv.archived !== true;
        
        return matchesSearch && matchesArchiveFilter;
    });

    const loadMessages = async (conversationId: string) => {
        try {
            // Busca mensagens do chat via API
            const conv = conversations.find((c) => c.id === conversationId);
            if (!conv) return;

            // O conversationId já é o chatId (ex: 5511999999999@c.us)
            const chatId = conv.participantId;
            
            const res = await fetch(`/api/whatsapp/messages?chatId=${encodeURIComponent(chatId)}&amount=50`);
            if (res.ok) {
                const data = await res.json();
                
                // Transforma as mensagens do formato wppconnect para o formato esperado
                const formattedMessages: Message[] = (data.messages || []).map((msg: any) => ({
                    id: msg.id?.id || msg.id || Date.now().toString(),
                    text: msg.body || msg.caption || '',
                    senderId: msg.fromMe ? parseInt(session?.user?.id || '0') : parseInt(msg.from?.replace('@c.us', '') || '0'),
                    senderName: msg.sender?.pushname || msg.sender?.name || 'Desconhecido',
                    senderRole: msg.fromMe ? session?.user?.role || '' : 'CLIENTE',
                    timestamp: new Date(msg.timestamp * 1000),
                    isRead: msg.ack === 3,
                }));
                
                setMessages(formattedMessages);
            } else {
                setMessages([]);
            }
        } catch (error) {
            console.error('Erro ao carregar mensagens:', error);
            setMessages([]);
        }
    };

    const handleSendMessage = async (fileUrl?: string, fileType?: 'image' | 'file', filename?: string) => {
        if ((!messageText.trim() && !fileUrl) || !selectedConversation) return;

        try {
            setUploadingFile(true);
            const conv = conversations.find((c) => c.id === selectedConversation);
            if (!conv) return;

            // Usa o ID completo do chat (pode ser @c.us, @g.us ou @lid)
            const chatId = conv.participantId.toString();

            // Envia a mensagem via API
            const res = await fetch('/api/whatsapp/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    chatId: chatId, // Envia o ID completo do chat
                    message: messageText,
                    type: fileType || 'text',
                    fileUrl: fileUrl,
                    filename: filename,
                    caption: fileUrl ? messageText : undefined,
                }),
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.error || 'Erro ao enviar mensagem');
            }

            // Adiciona a mensagem localmente (otimista)
            const newMessage: Message = {
                id: Date.now().toString(),
                text: fileUrl ? (messageText || `Enviou um ${fileType === 'image' ? 'arquivo de imagem' : 'arquivo'}`) : messageText,
                senderId: parseInt(session?.user?.id || '0'),
                senderName: session?.user?.name || '',
                senderRole: session?.user?.role || '',
                timestamp: new Date(),
                isRead: false,
            };

            setMessages([...messages, newMessage]);
            setMessageText('');

            // Recarrega as mensagens para garantir sincronização
            setTimeout(() => {
                loadMessages(selectedConversation);
            }, 1000);
        } catch (error) {
            console.error('Erro ao enviar mensagem:', error);
            toast.error(error instanceof Error ? error.message : 'Erro ao enviar mensagem');
        } finally {
            setUploadingFile(false);
        }
    };

    const handleFileUpload = async (file: File, type: 'image' | 'file') => {
        try {
            setUploadingFile(true);
            
            // Converte arquivo para base64 data URL
            // O wppconnect aceita data URLs para imagens e arquivos
            return new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = async () => {
                    try {
                        const dataUrl = reader.result as string;
                        // Envia a mensagem com o arquivo/imagem
                        await handleSendMessage(dataUrl, type, file.name);
                        resolve(dataUrl);
                    } catch (error) {
                        reject(error);
                    }
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        } catch (error) {
            console.error('Erro ao fazer upload do arquivo:', error);
            toast.error('Erro ao fazer upload do arquivo');
            throw error;
        } finally {
            setUploadingFile(false);
        }
    };

    const handleImageClick = () => {
        imageInputRef.current?.click();
    };

    const handleFileClick = () => {
        fileInputRef.current?.click();
    };

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) { // 10MB
                toast.error('A imagem deve ter no máximo 10MB');
                return;
            }
            await handleFileUpload(file, 'image');
        }
        // Limpa o input para permitir selecionar o mesmo arquivo novamente
        if (imageInputRef.current) {
            imageInputRef.current.value = '';
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 64 * 1024 * 1024) { // 64MB
                toast.error('O arquivo deve ter no máximo 64MB');
                return;
            }
            await handleFileUpload(file, 'file');
        }
        // Limpa o input para permitir selecionar o mesmo arquivo novamente
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const getSidebar = () => {
        if (!session?.user?.role) return null;
        
        switch (session.user.role) {
            case 'ADMIN':
                return <Sidebar />;
            case 'CLIENTE':
                return <Sidebarclient />;
            case 'PRESTADOR':
                return <Sidebarfreela />;
            default:
                return null;
        }
    };

    if (status === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-background">
            {getSidebar()}
            <div className="flex-1 flex flex-col">
                <div className="flex h-screen">
                    {/* Lista de Conversas */}
                    <div className="w-80 border-r border-border flex flex-col bg-card">
                        <div className="p-4 border-b border-border space-y-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xl font-semibold text-foreground">
                                    {showArchived ? 'Arquivadas' : 'Conversas'}
                                </h2>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setShowArchived(!showArchived)}
                                    className="flex items-center gap-2"
                                >
                                    {showArchived ? (
                                        <>
                                            <Inbox className="h-4 w-4" />
                                            Ver Ativas
                                        </>
                                    ) : (
                                        <>
                                            <Archive className="h-4 w-4" />
                                            Ver Arquivadas
                                        </>
                                    )}
                                </Button>
                            </div>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Buscar conversas..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto">
                            {loading ? (
                                <div className="flex justify-center py-8">
                                    <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                                </div>
                            ) : filteredConversations.length === 0 ? (
                                <div className="p-8 text-center text-muted-foreground">
                                    <p>Nenhuma conversa encontrada</p>
                                    <p className="text-sm mt-2">
                                        Suas conversas aparecerão aqui
                                    </p>
                                </div>
                            ) : (
                                filteredConversations.map((conv) => (
                                    <div
                                        key={conv.id}
                                        onClick={() => setSelectedConversation(conv.id)}
                                        className={`p-4 border-b border-border cursor-pointer hover:bg-accent/50 transition-colors ${
                                            selectedConversation === conv.id
                                                ? 'bg-primary/10 border-l-4 border-l-primary'
                                                : ''
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarFallback>
                                                    {conv.participantName
                                                        .substring(0, 2)
                                                        .toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <p className="font-semibold text-foreground truncate">
                                                        {conv.participantName}
                                                    </p>
                                                    {conv.lastMessageTime && (
                                                        <span className="text-xs text-muted-foreground">
                                                            {format(
                                                                conv.lastMessageTime,
                                                                'HH:mm',
                                                                { locale: ptBR }
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                                {conv.lastMessage && (
                                                    <p className="text-sm text-muted-foreground truncate">
                                                        {conv.lastMessage}
                                                    </p>
                                                )}
                                            </div>
                                            {conv.unreadCount > 0 && (
                                                <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                                                    {conv.unreadCount}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Área de Chat */}
                    <div className="flex-1 flex flex-col bg-muted/30">
                        {selectedConversation ? (
                            <>
                                {/* Cabeçalho do Chat */}
                                <div className="p-4 border-b border-border bg-card flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Avatar>
                                            <AvatarFallback>
                                                {conversations
                                                    .find((c) => c.id === selectedConversation)
                                                    ?.participantName.substring(0, 2)
                                                    .toUpperCase() || 'U'}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-semibold text-foreground">
                                                {conversations.find(
                                                    (c) => c.id === selectedConversation
                                                )?.participantName || 'Usuário'}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {conversations.find(
                                                    (c) => c.id === selectedConversation
                                                )?.participantRole || ''}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button variant="ghost" size="icon">
                                            <Phone className="h-5 w-5" />
                                        </Button>
                                        <Button variant="ghost" size="icon">
                                            <Video className="h-5 w-5" />
                                        </Button>
                                        <Button variant="ghost" size="icon">
                                            <MoreVertical className="h-5 w-5" />
                                        </Button>
                                    </div>
                                </div>

                                {/* Mensagens */}
                                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                    {messages.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                                            <p className="text-lg mb-2">
                                                Nenhuma mensagem ainda
                                            </p>
                                            <p className="text-sm">
                                                Envie uma mensagem para iniciar a conversa
                                            </p>
                                        </div>
                                    ) : (
                                        messages.map((message) => {
                                            const isOwnMessage =
                                                message.senderId ===
                                                parseInt(session?.user?.id || '0');
                                            return (
                                                <div
                                                    key={message.id}
                                                    className={`flex ${
                                                        isOwnMessage
                                                            ? 'justify-end'
                                                            : 'justify-start'
                                                    }`}
                                                >
                                                    <div
                                                        className={`max-w-[70%] rounded-lg p-3 ${
                                                            isOwnMessage
                                                                ? 'bg-primary text-primary-foreground'
                                                                : 'bg-card border border-border text-foreground'
                                                        }`}
                                                    >
                                                        {!isOwnMessage && (
                                                            <p className="text-xs font-semibold mb-1 opacity-80">
                                                                {message.senderName}
                                                            </p>
                                                        )}
                                                        <p className="text-sm whitespace-pre-wrap">
                                                            {message.text}
                                                        </p>
                                                        <p
                                                            className={`text-xs mt-1 ${
                                                                isOwnMessage
                                                                    ? 'text-primary-foreground/70'
                                                                    : 'text-muted-foreground'
                                                            }`}
                                                        >
                                                            {format(
                                                                message.timestamp,
                                                                'HH:mm',
                                                                { locale: ptBR }
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Input de Mensagem */}
                                <div className="p-4 border-t border-border bg-card">
                                    <div className="flex items-center gap-2">
                                        <Button variant="ghost" size="icon">
                                            <Paperclip className="h-5 w-5" />
                                        </Button>
                                        <Button variant="ghost" size="icon">
                                            <Camera className="h-5 w-5" />
                                        </Button>
                                        <div className="flex-1 relative">
                                            <Input
                                                placeholder="Digite uma mensagem..."
                                                value={messageText}
                                                onChange={(e) =>
                                                    setMessageText(e.target.value)
                                                }
                                                onKeyDown={(e) => {
                                                    if (
                                                        e.key === 'Enter' &&
                                                        !e.shiftKey
                                                    ) {
                                                        e.preventDefault();
                                                        handleSendMessage();
                                                    }
                                                }}
                                                className="pr-10"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="absolute right-1 top-1/2 transform -translate-y-1/2"
                                            >
                                                <Smile className="h-5 w-5" />
                                            </Button>
                                        </div>
                                        <Button
                                            onClick={() => handleSendMessage()}
                                            disabled={(!messageText.trim() && !uploadingFile) || uploadingFile}
                                            size="icon"
                                            className="bg-primary hover:bg-primary/90"
                                        >
                                            <Send className="h-5 w-5 text-primary-foreground" />
                                        </Button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 flex items-center justify-center">
                                <div className="text-center text-muted-foreground">
                                    <div className="mb-4 flex justify-center">
                                        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                                            <Phone className="h-10 w-10 text-primary" />
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-semibold text-foreground mb-2">
                                        Selecione uma conversa
                                    </h3>
                                    <p>
                                        Escolha uma conversa da lista para começar a
                                        conversar
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
