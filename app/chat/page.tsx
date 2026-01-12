'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Search, Send, Phone, Video, MoreVertical, Camera, Paperclip, Smile, Archive, Inbox, X } from 'lucide-react';
import { format, isToday, isYesterday, differenceInDays } from 'date-fns';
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
    imageUrl?: string; // URL da imagem (data URL ou URL pública)
    fileUrl?: string; // URL do arquivo
    fileType?: 'image' | 'file'; // Tipo do arquivo
    filename?: string; // Nome do arquivo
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

// Função helper para formatar data/hora estilo WhatsApp
function formatTime(date: Date): string {
    if (isToday(date)) {
        return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
        return 'Ontem';
    } else {
        const daysDiff = differenceInDays(new Date(), date);
        if (daysDiff < 7) {
            return format(date, 'EEEE', { locale: ptBR }); // Nome do dia da semana
        } else {
            return format(date, 'dd/MM/yyyy');
        }
    }
}

// Função helper para truncar a última mensagem
function truncateLastMessage(message: string | undefined, maxLength: number = 60): string {
    if (!message || message.trim() === '') return '';
    
    // Remove espaços extras e quebras de linha
    let cleaned = message.trim().replace(/\n+/g, ' ').replace(/\s+/g, ' ');
    
    // Se for muito longa (como base64), trunca
    if (cleaned.length > maxLength) {
        cleaned = cleaned.substring(0, maxLength) + '...';
    }
    
    return cleaned;
}

// Função helper para detectar se uma string é uma imagem base64
function isBase64Image(str: string): boolean {
    if (!str || typeof str !== 'string') return false;
    
    // Remove espaços e quebras de linha
    const cleaned = str.trim().replace(/\s/g, '');
    
    // Verifica se é um data URL de imagem
    if (cleaned.startsWith('data:image/')) return true;
    
    // Verifica se é base64 puro de imagem (sem prefixo data:)
    // Base64 válido contém apenas A-Z, a-z, 0-9, +, /, = e tem comprimento mínimo
    const base64Pattern = /^[A-Za-z0-9+/=]+$/;
    const isBase64 = base64Pattern.test(cleaned) && cleaned.length > 100;
    
    if (isBase64) {
        // Verifica os marcadores de início de imagens comuns
        // JPEG em base64 começa com /9j/4AAQ (que é o início de um JPEG codificado)
        const jpegStart = cleaned.startsWith('/9j/');
        // PNG em base64 começa com iVBORw0KGgo (que é o início de um PNG codificado)
        const pngStart = cleaned.startsWith('iVBORw0KGgo');
        // GIF em base64 começa com R0lGODlh ou R0lGODdh
        const gifStart = cleaned.startsWith('R0lGODlh') || cleaned.startsWith('R0lGODdh');
        // WebP em base64 começa com UklGR
        const webpStart = cleaned.startsWith('UklGR');
        
        return jpegStart || pngStart || gifStart || webpStart;
    }
    
    return false;
}

// Função helper para converter base64 puro em data URL
function convertBase64ToDataUrl(base64: string, mimeType: string = 'image/jpeg'): string {
    if (base64.startsWith('data:')) return base64;
    
    // Remove espaços e quebras de linha
    const cleaned = base64.trim().replace(/\s/g, '');
    
    // Detecta o tipo MIME baseado no início da string
    if (cleaned.startsWith('/9j/')) {
        mimeType = 'image/jpeg';
    } else if (cleaned.startsWith('iVBORw0KGgo')) {
        mimeType = 'image/png';
    } else if (cleaned.startsWith('R0lGODlh') || cleaned.startsWith('R0lGODdh')) {
        mimeType = 'image/gif';
    } else if (cleaned.startsWith('UklGR')) {
        mimeType = 'image/webp';
    }
    
    return `data:${mimeType};base64,${cleaned}`;
}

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
    const [selectedImage, setSelectedImage] = useState<string | null>(null); // Imagem selecionada para visualização em tela cheia
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const messagesPollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const lastMessageCountRef = useRef<number>(0);
    const lastMessageTimestampRef = useRef<Date | null>(null);
    const isUserAtBottomRef = useRef<boolean>(true);
    const isLoadingMessagesRef = useRef<boolean>(false);

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            router.push('/sigin');
            return;
        }

        // Primeira carga com loading
        loadConversations(false);

        // Polling para atualizar conversas a cada 2 segundos (silencioso, sem loading)
        pollingIntervalRef.current = setInterval(() => {
            loadConversations(true); // true = atualização silenciosa
        }, 2000);

        return () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
            }
        };
    }, [status, session, router]);

    useEffect(() => {
        if (selectedConversation) {
            // Limpa o polling anterior de mensagens
            if (messagesPollingIntervalRef.current) {
                clearInterval(messagesPollingIntervalRef.current);
            }

            // Reset das referências quando muda de conversa
            lastMessageCountRef.current = 0;
            lastMessageTimestampRef.current = null;

            // Carrega mensagens inicialmente
            loadMessages(selectedConversation);

            // Polling mais frequente para atualizar mensagens em tempo real (2 segundos)
            messagesPollingIntervalRef.current = setInterval(() => {
                if (!isLoadingMessagesRef.current && selectedConversation) {
                    loadMessages(selectedConversation, true); // true = polling mode
                }
            }, 2000);
        }

        return () => {
            if (messagesPollingIntervalRef.current) {
                clearInterval(messagesPollingIntervalRef.current);
            }
        };
    }, [selectedConversation]);

    useEffect(() => {
        // Scroll automático apenas se o usuário estiver no final
        if (isUserAtBottomRef.current) {
            scrollToBottom();
        }
    }, [messages]);

    // Detecta quando o usuário está no final da conversa
    useEffect(() => {
        const messagesContainer = messagesEndRef.current?.parentElement;
        if (!messagesContainer) return;

        const handleScroll = () => {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainer;
            const isAtBottom = scrollHeight - scrollTop - clientHeight < 100; // 100px de tolerância
            isUserAtBottomRef.current = isAtBottom;
        };

        messagesContainer.addEventListener('scroll', handleScroll);
        return () => messagesContainer.removeEventListener('scroll', handleScroll);
    }, [selectedConversation]);

    // Fecha o modal de imagem com a tecla ESC
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && selectedImage) {
                setSelectedImage(null);
            }
        };

        if (selectedImage) {
            document.addEventListener('keydown', handleEscape);
            // Previne scroll do body quando o modal está aberto
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [selectedImage]);

    const loadConversations = async (silent: boolean = false) => {
        try {
            // Só mostra loading na primeira carga, não nas atualizações de polling
            if (!silent) {
                setLoading(true);
            }
            const res = await fetch('/api/whatsapp/chats');
            if (res.ok) {
                const data = await res.json();
                // Sempre atualiza a lista, mesmo em modo silencioso
                setConversations(data.chats || []);
            } else {
                // Só limpa a lista se não for modo silencioso
                if (!silent) {
                    setConversations([]);
                }
            }
        } catch (error) {
            console.error('Erro ao carregar conversas:', error);
            // Só limpa a lista se não for modo silencioso
            if (!silent) {
                setConversations([]);
            }
        } finally {
            if (!silent) {
                setLoading(false);
            }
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

    const loadMessages = async (conversationId: string, isPolling: boolean = false) => {
        // Evita múltiplas requisições simultâneas
        if (isLoadingMessagesRef.current) return;
        
        try {
            isLoadingMessagesRef.current = true;
            
            // Busca mensagens do chat via API
            const conv = conversations.find((c) => c.id === conversationId);
            if (!conv) return;

            // O conversationId já é o chatId (ex: 5511999999999@c.us)
            const chatId = conv.participantId;
            
            const res = await fetch(`/api/whatsapp/messages?chatId=${encodeURIComponent(chatId)}&amount=50`);
            if (res.ok) {
                const data = await res.json();
                
                // Transforma as mensagens do formato wppconnect para o formato esperado
                const formattedMessages: Message[] = (data.messages || []).map((msg: any) => {
                    const body = msg.body || '';
                    const caption = msg.caption || '';
                    
                    // Detecta se a mensagem tem imagem ou mídia
                    const hasMedia = msg.hasMedia || msg.type === 'image' || msg.type === 'sticker' || msg.mimetype?.startsWith('image/');
                    const mediaUrl = msg.mediaUrl || msg.media?.url;
                    
                    // Verifica se o body é uma imagem base64 (com ou sem prefixo data:)
                    const bodyIsImage = isBase64Image(body);
                    
                    // Se tem mídia e é imagem, extrai a URL
                    let imageUrl: string | undefined = undefined;
                    let text: string = '';
                    
                    if (hasMedia && (msg.type === 'image' || msg.mimetype?.startsWith('image/'))) {
                        // Se tem mediaUrl, usa ele
                        if (mediaUrl) {
                            imageUrl = mediaUrl.startsWith('data:') ? mediaUrl : convertBase64ToDataUrl(mediaUrl, msg.mimetype || 'image/jpeg');
                        } else if (bodyIsImage) {
                            // Se não tem mediaUrl mas o body é imagem, usa o body
                            imageUrl = convertBase64ToDataUrl(body, msg.mimetype || 'image/jpeg');
                        }
                        // Texto é apenas a caption se houver
                        text = caption || '';
                    } else if (bodyIsImage) {
                        // Se o body é uma imagem base64, converte para data URL
                        imageUrl = convertBase64ToDataUrl(body, msg.mimetype || 'image/jpeg');
                        // Texto é apenas a caption se houver
                        text = caption || '';
                    } else {
                        // Mensagem de texto normal
                        text = body || caption || '';
                    }
                    
                    return {
                        id: msg.id?.id || msg.id || Date.now().toString(),
                        text: text,
                        senderId: msg.fromMe ? parseInt(session?.user?.id || '0') : parseInt(msg.from?.replace('@c.us', '') || '0'),
                        senderName: msg.sender?.pushname || msg.sender?.name || 'Desconhecido',
                        senderRole: msg.fromMe ? session?.user?.role || '' : 'CLIENTE',
                        timestamp: new Date(msg.timestamp * 1000),
                        isRead: msg.ack === 3,
                        imageUrl: imageUrl,
                        fileUrl: hasMedia && !imageUrl ? mediaUrl : undefined,
                        fileType: hasMedia ? (imageUrl ? 'image' : 'file') : undefined,
                        filename: msg.filename || msg.media?.filename || (imageUrl ? 'Imagem' : undefined),
                    };
                });
                
                // Se estiver em modo polling, só atualiza se houver novas mensagens
                if (isPolling) {
                    setMessages((prevMessages) => {
                        // Compara pelo ID e timestamp para detectar novas mensagens
                        const prevMessageIds = new Set(prevMessages.map(m => m.id));
                        const newMessages = formattedMessages.filter(m => !prevMessageIds.has(m.id));
                        
                        // Se houver novas mensagens, atualiza
                        if (newMessages.length > 0) {
                            // Atualiza referências
                            lastMessageCountRef.current = formattedMessages.length;
                            if (formattedMessages.length > 0) {
                                lastMessageTimestampRef.current = formattedMessages[formattedMessages.length - 1].timestamp;
                            }
                            
                            // Se o usuário estiver no final, faz scroll automático
                            if (isUserAtBottomRef.current) {
                                setTimeout(() => scrollToBottom(), 100);
                            }
                            
                            return formattedMessages;
                        }
                        
                        // Se não houver novas mensagens, mas a contagem mudou, atualiza (pode ter sido atualização de status)
                        if (formattedMessages.length !== prevMessages.length) {
                            lastMessageCountRef.current = formattedMessages.length;
                            return formattedMessages;
                        }
                        
                        // Verifica se alguma mensagem foi atualizada (ex: status de leitura)
                        const hasUpdates = formattedMessages.some((newMsg, index) => {
                            const oldMsg = prevMessages[index];
                            return !oldMsg || 
                                   oldMsg.isRead !== newMsg.isRead ||
                                   oldMsg.text !== newMsg.text;
                        });
                        
                        return hasUpdates ? formattedMessages : prevMessages;
                    });
                } else {
                    // Primeira carga ou recarga manual - sempre atualiza
                    setMessages(formattedMessages);
                    lastMessageCountRef.current = formattedMessages.length;
                    if (formattedMessages.length > 0) {
                        lastMessageTimestampRef.current = formattedMessages[formattedMessages.length - 1].timestamp;
                    }
                }
            } else {
                if (!isPolling) {
                    setMessages([]);
                }
            }
        } catch (error) {
            console.error('Erro ao carregar mensagens:', error);
            if (!isPolling) {
                setMessages([]);
            }
        } finally {
            isLoadingMessagesRef.current = false;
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

            const responseData = await res.json();
            
            // Adiciona a mensagem localmente (otimista)
            // Usa a URL pública do Firebase se disponível na resposta, senão usa o data URL original
            let finalImageUrl: string | undefined = undefined;
            let finalFileUrl: string | undefined = undefined;
            
            if (fileType === 'image') {
                // Se tem imageUrl na resposta, usa ele
                if (responseData.imageUrl) {
                    finalImageUrl = responseData.imageUrl;
                } else if (fileUrl) {
                    // Se fileUrl é base64 puro, converte para data URL
                    if (isBase64Image(fileUrl)) {
                        finalImageUrl = convertBase64ToDataUrl(fileUrl);
                    } else {
                        finalImageUrl = fileUrl;
                    }
                }
                // Para imagens, o texto é apenas a caption (messageText)
            } else if (fileType === 'file') {
                finalFileUrl = responseData.fileUrl || fileUrl;
            }
            
            const newMessage: Message = {
                id: Date.now().toString(),
                text: fileType === 'image' ? messageText : messageText, // Texto da legenda (se houver) ou mensagem normal
                senderId: parseInt(session?.user?.id || '0'),
                senderName: session?.user?.name || '',
                senderRole: session?.user?.role || '',
                timestamp: new Date(),
                isRead: false,
                imageUrl: finalImageUrl,
                fileUrl: finalFileUrl,
                fileType: fileType,
                filename: filename,
            };

            setMessages([...messages, newMessage]);
            setMessageText('');

            // Recarrega as mensagens para garantir sincronização (sem polling para evitar conflito)
            setTimeout(() => {
                loadMessages(selectedConversation, false);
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
        // Atualiza a referência de que o usuário está no final
        isUserAtBottomRef.current = true;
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
                        <div className="p-4 border-b border-border space-y-4 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
                            <div className="flex items-center justify-between">
                                <h2 className="text-2xl font-bold text-foreground">
                                    {showArchived ? 'Arquivadas' : 'Conversas'}
                                </h2>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setShowArchived(!showArchived)}
                                    className="flex items-center gap-2 hover:bg-accent/80 transition-colors"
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
                                    className="pl-10 bg-background/50 border-border/50 focus:border-primary/50"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto bg-background/30">
                            {loading ? (
                                <div className="flex justify-center py-12">
                                    <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                                </div>
                            ) : filteredConversations.length === 0 ? (
                                <div className="p-8 text-center text-muted-foreground">
                                    <p className="font-medium">Nenhuma conversa encontrada</p>
                                    <p className="text-sm mt-2 text-muted-foreground/70">
                                        Suas conversas aparecerão aqui
                                    </p>
                                </div>
                            ) : (
                                filteredConversations.map((conv) => {
                                    const isSelected = selectedConversation === conv.id;
                                    return (
                                        <div
                                            key={conv.id}
                                            onClick={() => setSelectedConversation(conv.id)}
                                            className={`relative px-4 py-3 cursor-pointer transition-all duration-200 group ${
                                                isSelected
                                                    ? 'bg-primary/10 border-l-4 border-l-primary'
                                                    : 'hover:bg-accent/60 active:bg-accent/80 border-l-4 border-l-transparent'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="relative flex-shrink-0">
                                                    <Avatar className="h-14 w-14 ring-2 ring-offset-2 ring-offset-background ring-primary/20 group-hover:ring-primary/40 transition-all">
                                                        {conv.avatar ? (
                                                            <AvatarImage 
                                                                src={conv.avatar} 
                                                                alt={conv.participantName}
                                                                className="object-cover"
                                                            />
                                                        ) : null}
                                                        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/40 text-primary font-semibold text-lg">
                                                            {conv.participantName
                                                                .split(' ')
                                                                .map(n => n[0])
                                                                .join('')
                                                                .substring(0, 2)
                                                                .toUpperCase()}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    {conv.unreadCount > 0 && (
                                                        <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center ring-2 ring-background shadow-sm animate-pulse">
                                                            {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-2 mb-1">
                                                        <p className={`font-semibold text-foreground truncate ${
                                                            conv.unreadCount > 0 ? 'font-bold' : ''
                                                        }`}>
                                                            {conv.participantName}
                                                        </p>
                                                        {conv.lastMessageTime && (
                                                            <span className={`text-xs flex-shrink-0 ${
                                                                conv.unreadCount > 0 
                                                                    ? 'text-primary font-medium' 
                                                                    : 'text-muted-foreground'
                                                            }`}>
                                                                {formatTime(conv.lastMessageTime)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        {conv.lastMessage && conv.lastMessage.trim() !== '' ? (
                                                            <p className={`text-sm truncate flex-1 min-w-0 ${
                                                                conv.unreadCount > 0 
                                                                    ? 'text-foreground font-medium' 
                                                                    : 'text-muted-foreground'
                                                            }`} title={conv.lastMessage}>
                                                                {truncateLastMessage(conv.lastMessage)}
                                                            </p>
                                                        ) : (
                                                            <p className="text-sm text-muted-foreground/60 italic">
                                                                Nenhuma mensagem
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Área de Chat */}
                    <div className="flex-1 flex flex-col bg-gradient-to-br from-background via-background to-muted/20">
                        {selectedConversation ? (
                            <>
                                {/* Cabeçalho do Chat */}
                                <div className="p-4 border-b border-border/50 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 flex items-center justify-between shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-10 w-10 ring-2 ring-primary/20">
                                            {conversations.find((c) => c.id === selectedConversation)?.avatar ? (
                                                <AvatarImage 
                                                    src={conversations.find((c) => c.id === selectedConversation)!.avatar!}
                                                    alt={conversations.find((c) => c.id === selectedConversation)?.participantName || 'Usuário'}
                                                    className="object-cover"
                                                />
                                            ) : null}
                                            <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/40 text-primary font-semibold">
                                                {conversations
                                                    .find((c) => c.id === selectedConversation)
                                                    ?.participantName.split(' ')
                                                    .map(n => n[0])
                                                    .join('')
                                                    .substring(0, 2)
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
                                    {/* <div className="flex items-center gap-1">
                                        <Button variant="ghost" size="icon" className="hover:bg-accent/80">
                                            <Phone className="h-5 w-5" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="hover:bg-accent/80">
                                            <Video className="h-5 w-5" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="hover:bg-accent/80">
                                            <MoreVertical className="h-5 w-5" />
                                        </Button>
                                    </div> */}
                                </div>

                                {/* Mensagens */}
                                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-background via-background/95 to-muted/10">
                                    {messages.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                                            <div className="mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                                                <Phone className="h-8 w-8 text-primary/60" />
                                            </div>
                                            <p className="text-lg font-medium mb-2">
                                                Nenhuma mensagem ainda
                                            </p>
                                            <p className="text-sm text-muted-foreground/70">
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
                                                        className={`max-w-[70%] min-w-0 rounded-2xl px-4 py-2 shadow-sm ${
                                                            isOwnMessage
                                                                ? 'bg-primary text-primary-foreground rounded-br-sm'
                                                                : 'bg-card border border-border/50 text-foreground rounded-bl-sm'
                                                        }`}
                                                    >
                                                        {!isOwnMessage && (
                                                            <p className="text-xs font-semibold mb-1 opacity-80">
                                                                {message.senderName}
                                                            </p>
                                                        )}
                                                        
                                                        {/* Renderiza imagem se houver */}
                                                        {message.imageUrl && (
                                                            <div className="mb-2 rounded-lg overflow-hidden max-w-full cursor-pointer" onClick={() => setSelectedImage(message.imageUrl || null)}>
                                                                <img
                                                                    src={message.imageUrl}
                                                                    alt={message.filename || 'Imagem'}
                                                                    className="w-auto h-auto max-w-full rounded-lg hover:opacity-90 transition-opacity"
                                                                    style={{ objectFit: 'contain' }}
                                                                    onError={(e) => {
                                                                        // Se falhar ao carregar, esconde a imagem
                                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                                    }}
                                                                />
                                                            </div>
                                                        )}
                                                        
                                                        {/* Renderiza arquivo se houver (e não for imagem) */}
                                                        {message.fileUrl && !message.imageUrl && (
                                                            <div className="mb-2 p-2 rounded-lg bg-background/50 border border-border/50 flex items-center gap-2">
                                                                <Paperclip className="h-4 w-4 flex-shrink-0" />
                                                                <a
                                                                    href={message.fileUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-sm hover:underline truncate"
                                                                >
                                                                    {message.filename || 'Arquivo'}
                                                                </a>
                                                            </div>
                                                        )}
                                                        
                                                        {/* Renderiza texto da mensagem se houver (caption da imagem ou texto normal) */}
                                                        {message.text && message.text.trim() && (
                                                            <p className="text-sm whitespace-pre-wrap" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                                                                {message.text}
                                                            </p>
                                                        )}
                                                        <div className="flex items-center justify-end gap-1 mt-1">
                                                            <p
                                                                className={`text-[11px] ${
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
                                                            {isOwnMessage && (
                                                                <span className={`text-[11px] ${
                                                                    message.isRead 
                                                                        ? 'text-primary-foreground/70' 
                                                                        : 'text-primary-foreground/50'
                                                                }`}>
                                                                    {message.isRead ? '✓✓' : '✓'}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Input de Mensagem */}
                                <div className="p-4 border-t border-border/50 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
                                    <div className="flex items-center gap-2">
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={handleFileClick}
                                            className="hover:bg-accent/80"
                                        >
                                            <Paperclip className="h-5 w-5" />
                                        </Button>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            className="hidden"
                                            onChange={handleFileChange}
                                            accept="*/*"
                                        />
                                        <Button 
                                            variant="ghost" 
                                            size="icon"
                                            onClick={handleImageClick}
                                            className="hover:bg-accent/80"
                                        >
                                            <Camera className="h-5 w-5" />
                                        </Button>
                                        <input
                                            ref={imageInputRef}
                                            type="file"
                                            className="hidden"
                                            onChange={handleImageChange}
                                            accept="image/*"
                                        />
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
                                                className="pr-10 bg-background/50 border-border/50 focus:border-primary/50 rounded-full"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="absolute right-1 top-1/2 transform -translate-y-1/2 hover:bg-accent/80"
                                            >
                                                <Smile className="h-5 w-5" />
                                            </Button>
                                        </div>
                                        <Button
                                            onClick={() => handleSendMessage()}
                                            disabled={(!messageText.trim() && !uploadingFile) || uploadingFile}
                                            size="icon"
                                            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <Send className="h-5 w-5" />
                                        </Button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-background via-background/95 to-muted/20">
                                <div className="text-center text-muted-foreground px-8">
                                    <div className="mb-6 flex justify-center">
                                        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center shadow-lg">
                                            <Phone className="h-12 w-12 text-primary/60" />
                                        </div>
                                    </div>
                                    <h3 className="text-2xl font-bold text-foreground mb-3">
                                        Selecione uma conversa
                                    </h3>
                                    <p className="text-muted-foreground/80 max-w-md">
                                        Escolha uma conversa da lista para começar a conversar
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal de Imagem em Tela Cheia */}
            {selectedImage && (
                <div 
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm"
                    onClick={() => setSelectedImage(null)}
                >
                    <div className="relative w-full h-full flex items-center justify-center p-4">
                        {/* Botão de Fechar */}
                        <button
                            onClick={() => setSelectedImage(null)}
                            className="absolute top-4 right-4 z-10 p-3 rounded-full bg-black/70 hover:bg-black/90 text-white transition-colors shadow-lg"
                            aria-label="Fechar imagem"
                        >
                            <X className="h-6 w-6" />
                        </button>
                        
                        {/* Imagem Ampliada */}
                        <img
                            src={selectedImage}
                            alt="Imagem ampliada"
                            className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
                            style={{ maxWidth: '98vw', maxHeight: '98vh' }}
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
