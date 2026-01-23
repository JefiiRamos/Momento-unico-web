'use client';

import { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'react-toastify';
import { Send, File, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import DynamicSidebar from '@/components/dynamic-sidebar';

interface Chat {
    id: number;
    especialidade: string;
    lastMessage: {
        content: string;
        createdAt: string;
        user: {
            name: string;
        };
    } | null;
}

interface Message {
    id: number;
    content: string;
    fileUrl?: string | null;
    fileName?: string | null;
    fileType?: string | null;
    createdAt: string;
    user: {
        id: number;
        name: string;
        avatar?: string | null;
        role: string;
    };
}

const formatEspecialidade = (especialidade: string): string => {
    const especialidades: Record<string, string> = {
        'FOTOGRAFO': '📷 Fotógrafos',
        'EDITOR_FOTO': '🎨 Editores de Foto',
        'EDITOR_VIDEO': '🎬 Editores de Vídeo',
        'VIDEO_MAKER': '🎥 Vídeo Makers',
        'DRONE_OPERADOR': '🚁 Operadores de Drone',
        'DESIGNER_GRAFICO': '🖼️ Designers Gráficos',
        'PRODUTOR_AUDIOVISUAL': '🎞️ Produtores Audiovisuais',
        'OUTRO': '🔧 Outros',
    };
    return especialidades[especialidade] || especialidade;
};

export default function ChatInternoClient() {
    const { data: session } = useSession();
    const [chats, setChats] = useState<Chat[]>([]);
    const [selectedChat, setSelectedChat] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messageText, setMessageText] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [lastMessageTimestamp, setLastMessageTimestamp] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // Carregar chats disponíveis
    useEffect(() => {
        loadChats();
    }, []);

    // Carregar mensagens quando selecionar um chat
    useEffect(() => {
        if (selectedChat) {
            // Resetar timestamp ao trocar de chat
            setLastMessageTimestamp(null);
            loadMessages(selectedChat, false);
        }

        return () => {
            // Limpar polling ao trocar de chat
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
        };
    }, [selectedChat]);

    // Iniciar polling após carregar mensagens iniciais
    useEffect(() => {
        if (selectedChat && lastMessageTimestamp !== null) {
            // Limpar intervalo anterior se existir
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
            }

            // Iniciar polling para novas mensagens
            pollingIntervalRef.current = setInterval(() => {
                checkNewMessages(selectedChat);
            }, 2000); // Verifica a cada 2 segundos

            return () => {
                if (pollingIntervalRef.current) {
                    clearInterval(pollingIntervalRef.current);
                    pollingIntervalRef.current = null;
                }
            };
        }
    }, [selectedChat, lastMessageTimestamp]);

    // Scroll para última mensagem
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const loadChats = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/internal-chat');
            if (!res.ok) throw new Error('Erro ao carregar chats');

            const data = await res.json();
            setChats(data);

            // Selecionar o primeiro chat automaticamente
            if (data.length > 0 && !selectedChat) {
                setSelectedChat(data[0].especialidade);
            }
        } catch (error) {
            console.error('Erro ao carregar chats:', error);
            toast.error('Erro ao carregar chats');
        } finally {
            setLoading(false);
        }
    };

    const loadMessages = async (especialidade: string, silent = false) => {
        try {
            if (!silent) setLoadingMessages(true);

            const url = `/api/internal-chat/${especialidade}/messages?limit=50`;

            const res = await fetch(url);
            if (!res.ok) throw new Error('Erro ao carregar mensagens');

            const data = await res.json();

            if (data.messages && data.messages.length > 0) {
                setMessages(data.messages);
                
                // Atualizar timestamp da última mensagem
                const lastMsg = data.messages[data.messages.length - 1];
                setLastMessageTimestamp(lastMsg.createdAt);
            } else {
                setMessages([]);
                setLastMessageTimestamp(null);
            }
        } catch (error) {
            console.error('Erro ao carregar mensagens:', error);
            if (!silent) toast.error('Erro ao carregar mensagens');
        } finally {
            if (!silent) setLoadingMessages(false);
        }
    };

    const checkNewMessages = async (especialidade: string) => {
        if (!lastMessageTimestamp) return;

        try {
            const url = `/api/internal-chat/${especialidade}/messages?cursor=${encodeURIComponent(lastMessageTimestamp)}`;

            const res = await fetch(url);
            if (!res.ok) return; // Silenciosamente ignora erros no polling

            const data = await res.json();

            if (data.messages && data.messages.length > 0) {
                // Adicionar apenas novas mensagens
                setMessages((prev) => {
                    const existingIds = new Set(prev.map((m) => m.id));
                    const newMessages = data.messages.filter((msg: Message) => !existingIds.has(msg.id));
                    
                    if (newMessages.length > 0) {
                        // Atualizar timestamp da última mensagem
                        const lastNewMsg = newMessages[newMessages.length - 1];
                        setLastMessageTimestamp(lastNewMsg.createdAt);
                        
                        return [...prev, ...newMessages];
                    }
                    return prev;
                });
            }
        } catch (error) {
            // Silenciosamente ignora erros no polling para não poluir o console
            console.debug('Erro ao verificar novas mensagens:', error);
        }
    };

    const handleSendMessage = async (fileUrl?: string, fileName?: string, fileType?: string) => {
        if ((!messageText.trim() && !fileUrl) || !selectedChat || sending) return;

        try {
            setSending(true);

            const res = await fetch(`/api/internal-chat/${selectedChat}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: messageText,
                    fileUrl,
                    fileName,
                    fileType,
                }),
            });

            if (!res.ok) throw new Error('Erro ao enviar mensagem');

            const newMessage = await res.json();
            setMessages((prev) => [...prev, newMessage]);
            setMessageText('');

            // Atualizar timestamp da última mensagem
            setLastMessageTimestamp(newMessage.createdAt);

            // Atualizar lista de chats
            await loadChats();
        } catch (error) {
            console.error('Erro ao enviar mensagem:', error);
            toast.error('Erro ao enviar mensagem');
        } finally {
            setSending(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setSending(true);
            toast.info('Enviando arquivo...');

            // Upload para Firebase
            const formData = new FormData();
            formData.append('file', file);

            const uploadRes = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            if (!uploadRes.ok) throw new Error('Erro ao fazer upload');

            const { url, fileName } = await uploadRes.json();
            const fileType = file.type.startsWith('image/') ? 'image' : 'file';

            await handleSendMessage(url, fileName, fileType);
        } catch (error) {
            console.error('Erro ao enviar arquivo:', error);
            toast.error('Erro ao enviar arquivo');
        } finally {
            setSending(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);

        if (minutes < 1) return 'Agora';
        if (minutes < 60) return `${minutes}m`;
        if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
        return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    };

    if (loading) {
        return (
            <div className="flex h-screen">
                <DynamicSidebar />
                <div className="flex-1 flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-background">
            <DynamicSidebar />

            <div className="flex-1 flex">
                {/* Lista de Chats */}
                <div className="w-80 border-r border-border bg-card">
                    <div className="p-4 border-b border-border">
                        <h2 className="text-lg font-semibold">Chat Interno</h2>
                        <p className="text-sm text-muted-foreground">Grupos por especialidade</p>
                    </div>

                    <div className="overflow-y-auto h-[calc(100vh-80px)]">
                        {chats.length === 0 ? (
                            <div className="p-4 text-center text-muted-foreground">
                                <p className="text-sm">Você não tem acesso a nenhum grupo de chat interno.</p>
                                <p className="text-xs mt-2">Apenas administradores e freelancers têm acesso.</p>
                            </div>
                        ) : (
                            chats.map((chat) => (
                                <button
                                    key={chat.id}
                                    onClick={() => setSelectedChat(chat.especialidade)}
                                    className={`w-full p-4 text-left border-b border-border hover:bg-accent transition-colors ${
                                        selectedChat === chat.especialidade ? 'bg-accent' : ''
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex-1">
                                            <p className="font-medium">{formatEspecialidade(chat.especialidade)}</p>
                                            {chat.lastMessage && (
                                                <p className="text-sm text-muted-foreground truncate">
                                                    {chat.lastMessage.user.name}: {chat.lastMessage.content.substring(0, 30)}
                                                    {chat.lastMessage.content.length > 30 ? '...' : ''}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Área de Chat */}
                <div className="flex-1 flex flex-col">
                    {selectedChat ? (
                        <>
                            {/* Header do Chat */}
                            <div className="p-4 border-b border-border bg-card">
                                <h3 className="font-semibold">{formatEspecialidade(selectedChat)}</h3>
                                <p className="text-sm text-muted-foreground">Grupo de trabalho</p>
                            </div>

                            {/* Mensagens */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                {loadingMessages && messages.length === 0 ? (
                                    <div className="flex items-center justify-center h-full">
                                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                                    </div>
                                ) : messages.length === 0 ? (
                                    <div className="flex items-center justify-center h-full text-muted-foreground">
                                        <p>Nenhuma mensagem ainda. Seja o primeiro a enviar!</p>
                                    </div>
                                ) : (
                                    messages.map((message) => {
                                        const isOwn = message.user.id === parseInt(session?.user?.id || '0');
                                        return (
                                            <div
                                                key={message.id}
                                                className={`flex gap-3 ${isOwn ? 'flex-row-reverse' : ''}`}
                                            >
                                                <Avatar className="h-8 w-8">
                                                    {message.user.avatar ? (
                                                        <AvatarImage src={message.user.avatar} />
                                                    ) : null}
                                                    <AvatarFallback>
                                                        {message.user.name.substring(0, 2).toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>

                                                <div className={`flex flex-col gap-1 ${isOwn ? 'items-end' : 'items-start'}`}>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-medium">{message.user.name}</span>
                                                        {message.user.role === 'ADMIN' && (
                                                            <Badge variant="outline" className="text-xs">Admin</Badge>
                                                        )}
                                                        <span className="text-xs text-muted-foreground">
                                                            {formatTime(message.createdAt)}
                                                        </span>
                                                    </div>

                                                    <Card className={`p-3 max-w-md ${isOwn ? 'bg-primary text-primary-foreground' : ''}`}>
                                                        {message.fileUrl && (
                                                            <div className="mb-2">
                                                                {message.fileType === 'image' ? (
                                                                    <img
                                                                        src={message.fileUrl}
                                                                        alt={message.fileName || 'Imagem'}
                                                                        className="max-w-full rounded-lg"
                                                                    />
                                                                ) : (
                                                                    <a
                                                                        href={message.fileUrl}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="flex items-center gap-2 text-sm underline"
                                                                    >
                                                                        <File className="h-4 w-4" />
                                                                        {message.fileName || 'Arquivo'}
                                                                    </a>
                                                                )}
                                                            </div>
                                                        )}
                                                        {message.content && <p className="whitespace-pre-wrap">{message.content}</p>}
                                                    </Card>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input de Mensagem */}
                            <div className="p-4 border-t border-border bg-card">
                                <div className="flex gap-2">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        className="hidden"
                                        onChange={handleFileUpload}
                                        accept="image/*,video/*,.pdf,.doc,.docx"
                                    />

                                    <Input
                                        value={messageText}
                                        onChange={(e) => setMessageText(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSendMessage();
                                            }
                                        }}
                                        placeholder="Digite sua mensagem..."
                                        disabled={sending}
                                        className="flex-1"
                                    />

                                    <Button
                                        onClick={() => handleSendMessage()}
                                        disabled={sending || (!messageText.trim() && !fileInputRef.current?.files?.length)}
                                    >
                                        {sending ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Send className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-muted-foreground">
                            <p>Selecione um grupo para começar a conversar</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
