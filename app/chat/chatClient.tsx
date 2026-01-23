'use client';

// Força renderização dinâmica para evitar erros durante o build

import { useSession } from 'next-auth/react';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Search, Send, Phone, Video, MoreVertical, Paperclip, Smile, X, Download, File, Sparkles, Zap, AlertCircle } from 'lucide-react';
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
    messageId?: string; // ID da mensagem para download de mídia em alta qualidade
    mimeType?: string; // Tipo MIME do arquivo (para download)
};

type Conversation = {
    id: string; // ID do chat (ex: 5511999999999@c.us)
    participantId: string; // ID do participante
    participantName: string;
    participantRole: string;
    lastMessage?: string;
    lastMessageType?: 'text' | 'file' | 'audio' | 'image';
    lastMessageFilename?: string;
    lastMessageAudioDuration?: number;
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

// Função helper para formatar duração de áudio
function formatAudioDuration(seconds: number | undefined): string {
    if (!seconds) return '(0:00)';
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    
    if (mins > 0) {
        return `(${mins}:${secs.toString().padStart(2, '0')})`;
    }
    return `(0:${secs.toString().padStart(2, '0')})`;
}

// Função helper para converter timestamp para Date ou número
function getTimestampValue(timestamp: Date | string | undefined): number {
    if (!timestamp) return 0;
    if (timestamp instanceof Date) return timestamp.getTime();
    if (typeof timestamp === 'string') {
        const date = new Date(timestamp);
        return isNaN(date.getTime()) ? 0 : date.getTime();
    }
    if (typeof timestamp === 'number') return timestamp;
    return 0;
}

// Função helper para formatar a última mensagem para exibição
function formatLastMessagePreview(conv: Conversation): string {
    // Se tem tipo específico, formata de acordo (prioridade: sempre mostrar tipo de mídia)
    if (conv.lastMessageType === 'file') {
        return `📎 ${conv.lastMessageFilename || 'Arquivo'}`;
    }
    
    if (conv.lastMessageType === 'audio') {
        return `🎤 ${formatAudioDuration(conv.lastMessageAudioDuration)}`;
    }
    
    if (conv.lastMessageType === 'image') {
        // Se tem caption, mostra junto com o ícone
        if (conv.lastMessage && conv.lastMessage.trim() !== '') {
            return `📷 ${truncateLastMessage(conv.lastMessage, 40)}`;
        }
        return '📷 Foto';
    }
    
    // Para texto ou se não tiver tipo definido mas tem mensagem, usa a mensagem original
    if (conv.lastMessage && conv.lastMessage.trim() !== '') {
        // Verifica se é base64 (imagem ou arquivo) e não mostra o conteúdo bruto
        if (isBase64Image(conv.lastMessage)) {
            // Se for imagem base64 mas não foi detectada como tipo image, mostra como foto
            return '📷 Foto';
        }
        // Se a mensagem for muito longa (provavelmente base64 de arquivo), mostra indicador
        if (conv.lastMessage.length > 200 && !conv.lastMessage.includes(' ')) {
            return '📎 Arquivo';
        }
        return truncateLastMessage(conv.lastMessage);
    }
    
    // Se tem tipo mas não tem mensagem, mostra o tipo genérico
    if (conv.lastMessageType === 'text') {
        return 'Mensagem de texto';
    }
    
    // Se tem timestamp mas não tem mensagem, significa que há mensagens mas não conseguimos carregar
    // Nesse caso, mostra um indicador genérico
    if (conv.lastMessageTime) {
        return 'Mensagem';
    }
    
    // Fallback final - retorna string vazia se não tiver nada
    return '';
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
    
    // Detecta o tipo MIME baseado no início da string (apenas para imagens)
    // Para outros tipos de arquivo, usa o mimeType fornecido
    if (!mimeType || mimeType === 'image/jpeg' || mimeType === 'application/octet-stream') {
        if (cleaned.startsWith('/9j/')) {
            mimeType = 'image/jpeg';
        } else if (cleaned.startsWith('iVBORw0KGgo')) {
            mimeType = 'image/png';
        } else if (cleaned.startsWith('R0lGODlh') || cleaned.startsWith('R0lGODdh')) {
            mimeType = 'image/gif';
        } else if (cleaned.startsWith('UklGR')) {
            mimeType = 'image/webp';
        } else if (!mimeType || mimeType === 'application/octet-stream') {
            // Se não conseguir detectar e não foi fornecido um mimeType, tenta detectar por extensão comum
            // Mas para arquivos genéricos, mantém application/octet-stream
            mimeType = 'application/octet-stream';
        }
    }
    
    return `data:${mimeType};base64,${cleaned}`;
}



// Componente para renderizar imagens com alta qualidade (estilo WhatsApp Web)
const ImageMessage = ({ 
    message, 
    onImageClick, 
    loadHighQualityImage,
    highQualityImages,
    chatId
}: { 
    message: Message; 
    onImageClick: (url: string) => void;
    loadHighQualityImage: (messageId: string, currentImageUrl: string, chatId?: string) => Promise<string | null>;
    highQualityImages: Map<string, string>;
    chatId?: string;
}) => {
    const [imageUrl, setImageUrl] = useState<string>(message.imageUrl || '');
    const [isLoadingHQ, setIsLoadingHQ] = useState(false);
    const [hasLoadedHQ, setHasLoadedHQ] = useState(false);
    const imgRef = useRef<HTMLImageElement | null>(null);
    const loadedDimensionsRef = useRef<{ width: number; height: number } | null>(null);

    

    useEffect(() => {
        // Inicializa com imagem do cache se disponível
        if (message.messageId && highQualityImages.has(message.messageId)) {
            const hqUrl = highQualityImages.get(message.messageId);
            if (hqUrl) {
                setImageUrl(hqUrl);
                setHasLoadedHQ(true);
                return;
            }
        }
        
        // Se a imagem já é uma URL do Firebase ou HTTP, não precisa carregar em alta qualidade
        const currentUrl = message.imageUrl || '';
        if (currentUrl.startsWith('https://storage.googleapis.com') || 
            currentUrl.startsWith('https://') || 
            currentUrl.startsWith('http://')) {
            // Já está em alta qualidade, não precisa carregar
            setImageUrl(currentUrl);
            return;
        }

        // Define imagem inicial
        setImageUrl(currentUrl);

        // Verifica se já tem versão em alta qualidade no cache (após definir inicial)
        if (message.messageId && highQualityImages.has(message.messageId)) {
            const hqUrl = highQualityImages.get(message.messageId);
            if (hqUrl && hqUrl !== currentUrl) {
                // Usa setTimeout para garantir que a mudança seja após o render inicial
                setTimeout(() => {
                    setImageUrl(hqUrl);
                    setHasLoadedHQ(true);
                    // Reseta dimensões para permitir novo cálculo
                    loadedDimensionsRef.current = null;
                }, 0);
            }
        } else if (message.messageId && !hasLoadedHQ && !isLoadingHQ && message.messageId.trim() !== '') {
            // Carrega versão em alta qualidade em background (apenas uma vez)
            setIsLoadingHQ(true);
            loadHighQualityImage(message.messageId, message.imageUrl || '', chatId)
                .then((hqUrl) => {
                    if (hqUrl && hqUrl !== message.imageUrl) {
                        // Usa setTimeout para garantir que a mudança seja suave
                        setTimeout(() => {
                            setImageUrl(hqUrl);
                            setHasLoadedHQ(true);
                            // Reseta dimensões para permitir novo cálculo
                            loadedDimensionsRef.current = null;
                        }, 0);
                    } else {
                        // Se não retornou uma URL diferente, marca como tentado
                        setHasLoadedHQ(true);
                    }
                })
                .catch(() => {
                    // Se falhar, marca como tentado para não tentar novamente
                    setHasLoadedHQ(true);
                })
                .finally(() => {
                    setIsLoadingHQ(false);
                });
        }
    }, [message.messageId, message.imageUrl, highQualityImages, hasLoadedHQ, isLoadingHQ, loadHighQualityImage]);

    return (
        <div 
            className="mb-2 rounded-lg overflow-hidden cursor-pointer group relative"
            onClick={() => onImageClick(imageUrl)}
            style={{ 
                width: '100%',
                maxWidth: '100%',
                display: 'block',
                borderRadius: '7.5px',
                overflow: 'hidden',
            }}
        >
            <img
                ref={(el) => {
                    imgRef.current = el;
                }}
                src={imageUrl}
                alt={message.filename || 'Imagem'}
                className="transition-opacity duration-200 group-hover:opacity-95"
                style={{ 
                    objectFit: 'contain',
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                    maxWidth: '500px',
                    maxHeight: '500px',
                    borderRadius: '7.5px',
                    // Propriedades para melhor qualidade de renderização
                    WebkitBackfaceVisibility: 'hidden',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
                    backfaceVisibility: 'hidden',
                    // Força renderização em alta qualidade - evita compressão
                    WebkitFontSmoothing: 'antialiased',
                    MozOsxFontSmoothing: 'grayscale',
                    imageRendering: 'auto',
                }}
                onLoad={(e) => {
                    const img = e.target as HTMLImageElement;
                    
                    // Evita re-aplicar estilos se já foi aplicado (previne blur)
                    if (loadedDimensionsRef.current) {
                        const { width, height } = loadedDimensionsRef.current;
                        if (img.style.width === `${width}px` && img.style.height === `${height}px`) {
                            return;
                        }
                    }
                    
                    // Tamanho fixo máximo para todas as imagens (como WhatsApp Web)
                    const MAX_WIDTH = 500;
                    const MAX_HEIGHT = 500;
                    
                    if (img.naturalWidth && img.naturalHeight) {
                        const aspectRatio = img.naturalWidth / img.naturalHeight;
                        
                        // Calcula dimensões mantendo proporção, mas limitando ao máximo
                        let finalWidth = MAX_WIDTH;
                        let finalHeight = MAX_WIDTH / aspectRatio;
                        
                        // Se a altura exceder o máximo, ajusta pela altura
                        if (finalHeight > MAX_HEIGHT) {
                            finalHeight = MAX_HEIGHT;
                            finalWidth = MAX_HEIGHT * aspectRatio;
                        }
                        
                        // Aplica dimensões fixas mantendo qualidade e proporção
                        img.style.width = `${finalWidth}px`;
                        img.style.height = `${finalHeight}px`;
                        img.style.maxWidth = `${finalWidth}px`;
                        img.style.maxHeight = `${finalHeight}px`;
                        img.style.objectFit = 'contain';
                        
                        // Força renderização em alta qualidade
                        img.style.imageRendering = 'auto';
                        
                        // Salva dimensões para evitar re-aplicação
                        loadedDimensionsRef.current = { width: finalWidth, height: finalHeight };
                    }
                }}
                onError={(e) => {
                    // Se falhar ao carregar, tenta usar a imagem original
                    if (imageUrl !== message.imageUrl) {
                        setImageUrl(message.imageUrl || '');
                    } else {
                        (e.target as HTMLImageElement).style.display = 'none';
                    }
                }}
                loading="lazy"
                decoding="async"
            />
        </div>
    );
};

function ChatContent() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messageText, setMessageText] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [uploadingFile, setUploadingFile] = useState(false); // Controla upload de arquivo
    const [selectedImage, setSelectedImage] = useState<string | null>(null); // Imagem selecionada para visualização em tela cheia

        // ======= MODO IA (por conversa) =======
        const [aiModeByChat, setAiModeByChat] = useState<Record<string, boolean>>({});
        const [isTogglingAI, setIsTogglingAI] = useState(false);

        // Carrega do localStorage
        useEffect(() => {
            if (typeof window === "undefined") return;
            try {
                const raw = localStorage.getItem("whatsapp_ai_mode_by_chat");
                if (raw) setAiModeByChat(JSON.parse(raw));
            } catch (e) {
                console.error("Erro ao carregar aiModeByChat:", e);
            }
        }, []);
    
        // Salva no localStorage
        useEffect(() => {
            if (typeof window === "undefined") return;
            try {
                localStorage.setItem(
                    "whatsapp_ai_mode_by_chat",
                    JSON.stringify(aiModeByChat)
                );
            } catch (e) {
                console.error("Erro ao salvar aiModeByChat:", e);
            }
        }, [aiModeByChat]);

        // Carrega estado do modo IA do banco quando uma conversa é selecionada
        useEffect(() => {
            if (!selectedConversation) return;

            const conv = conversations.find((c) => c.id === selectedConversation);
            if (!conv) return;

            const chatId = conv.participantId;

            // Busca estado atual do banco de dados
            fetch(`/api/whatsapp/ai-mode?chatId=${encodeURIComponent(chatId)}`)
                .then((res) => res.json())
                .then((data) => {
                    if (data.ok && typeof data.aiEnabled === "boolean") {
                        setAiModeByChat((prev) => ({
                            ...prev,
                            [selectedConversation]: data.aiEnabled,
                        }));
                    }
                })
                .catch((error) => {
                    console.error("Erro ao carregar estado do modo IA:", error);
                });
        }, [selectedConversation, conversations]);
    
        const isAiEnabledForSelected = selectedConversation
            ? !!aiModeByChat[selectedConversation]
            : false;
    
        const toggleAiMode = async () => {
            if (!selectedConversation || isTogglingAI) return;

            const conv = conversations.find((c) => c.id === selectedConversation);
            if (!conv) return;

            const chatId = conv.participantId; // ID real do chat
            const newValue = !aiModeByChat[selectedConversation];

            setIsTogglingAI(true);

            // Atualiza UI (otimista)
            setAiModeByChat((prev) => ({ ...prev, [selectedConversation]: newValue }));

            // Persiste no backend
            try {
                const res = await fetch("/api/whatsapp/ai-mode", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ chatId, enabled: newValue }),
                });

                if (!res.ok) {
                // Reverte se falhar
                setAiModeByChat((prev) => ({ ...prev, [selectedConversation]: !newValue }));
                toast.error("Falha ao salvar Modo IA");
                } else {
                    toast.success(newValue ? "Modo IA ativado" : "Modo IA desativado", {
                        position: "top-right",
                        autoClose: 2000,
                    });
                }
            } catch {
                setAiModeByChat((prev) => ({ ...prev, [selectedConversation]: !newValue }));
                toast.error("Falha ao salvar Modo IA");
            } finally {
                setIsTogglingAI(false);
            }
            };

    

    // Função para carregar cache do localStorage
    const loadImageCacheFromStorage = (): Map<string, string> => {
        if (typeof window === 'undefined') return new Map();
        try {
            const cached = localStorage.getItem('whatsapp_hq_images');
            if (cached) {
                const parsed = JSON.parse(cached);
                return new Map(Object.entries(parsed));
            }
        } catch (error) {
            console.error('Erro ao carregar cache de imagens:', error);
        }
        return new Map();
    };

    // Função para salvar cache no localStorage
    const saveImageCacheToStorage = (cache: Map<string, string>) => {
        if (typeof window === 'undefined') return;
        try {
            const obj = Object.fromEntries(cache);
            localStorage.setItem('whatsapp_hq_images', JSON.stringify(obj));
        } catch (error) {
            console.error('Erro ao salvar cache de imagens:', error);
        }
    };

    const lastCursorByChatRef = useRef<Record<string, number>>({});
    const [highQualityImages, setHighQualityImages] = useState<Map<string, string>>(() => loadImageCacheFromStorage()); // Cache de imagens em alta qualidade
    const fileInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const messagesPollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const lastMessageCountRef = useRef<number>(0);
    const lastMessageTimestampRef = useRef<Date | null>(null);
    const isUserAtBottomRef = useRef<boolean>(true);
    const isLoadingMessagesRef = useRef<boolean>(false);
    const consecutiveErrorsRef = useRef<number>(0); // Contador de erros consecutivos
    const currentPollingIntervalRef = useRef<number>(1000); // ✅ Intervalo mais rápido: 1 segundo
    const retryAttemptsRef = useRef<number>(0); // Contador de tentativas de retry
    const hasChatsRef = useRef<boolean>(false); // ✅ Ref para verificar se já tem chats
    const lastInboundMessageTimeRef = useRef<number>(0); // Timestamp da última mensagem recebida (não enviada por você)
    const fastPollingTimeoutRef = useRef<NodeJS.Timeout | null>(null); // Timeout para polling rápido após mensagem recebida

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            // Evita redirecionamento se já estiver na página de login
            if (typeof window !== 'undefined' && !window.location.pathname.includes('/sigin')) {
                router.push('/sigin');
            }
            return;
        }

        // ✅ Primeira carga imediata e agressiva
        loadConversations(false);
        
        // ✅ Múltiplas tentativas rápidas se não recebeu dados
        const quickRetries = [
            setTimeout(() => {
                if (!hasChatsRef.current) {
                    console.log('[Chat] Retry rápido #1 após 300ms...');
                    loadConversations(false, 1);
                }
            }, 300),
            setTimeout(() => {
                if (!hasChatsRef.current) {
                    console.log('[Chat] Retry rápido #2 após 800ms...');
                    loadConversations(false, 2);
                }
            }, 800),
            setTimeout(() => {
                if (!hasChatsRef.current) {
                    console.log('[Chat] Retry rápido #3 após 1500ms...');
                    loadConversations(false, 3);
                }
            }, 1500),
        ];

        // ✅ Polling mais frequente para atualizar conversas (silencioso, sem loading)
        const startPolling = () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
            }
            // ✅ Polling a cada 1 segundo para buscar conversas rapidamente
            pollingIntervalRef.current = setInterval(() => {
                loadConversations(true); // true = atualização silenciosa
            }, currentPollingIntervalRef.current);
        };
        startPolling();
        
        return () => {
            quickRetries.forEach(timeout => clearTimeout(timeout));
        };

        return () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
            }
        };
    }, [status, session, router]);

    useEffect(() => {
        if (selectedConversation) {
            // ✅ CRÍTICO: Limpa o polling anterior de mensagens ANTES de qualquer outra coisa
            if (messagesPollingIntervalRef.current) {
                clearInterval(messagesPollingIntervalRef.current);
                messagesPollingIntervalRef.current = null;
            }
            
            // Limpa polling rápido adicional
            if ((messagesPollingIntervalRef as any).fastCheck) {
                clearInterval((messagesPollingIntervalRef as any).fastCheck);
                (messagesPollingIntervalRef as any).fastCheck = null;
            }
            
            if (fastPollingTimeoutRef.current) {
                clearTimeout(fastPollingTimeoutRef.current);
                fastPollingTimeoutRef.current = null;
            }

            // ✅ CRÍTICO: Limpa as mensagens IMEDIATAMENTE ao trocar de chat
            // Isso evita que mensagens do chat anterior apareçam enquanto carrega o novo
            setMessages([]);
            
            // ✅ CRÍTICO: Marca como não carregando para permitir nova carga
            isLoadingMessagesRef.current = false;

            // Reset das referências quando muda de conversa
            lastMessageCountRef.current = 0;
            lastMessageTimestampRef.current = null;
            
            // ✅ CRÍTICO: Limpa TODOS os cursors de chats anteriores
            // Mantém apenas o cursor do chat atual (será definido na primeira carga)
            lastCursorByChatRef.current = {};

            // ✅ Pequeno delay para garantir que o estado foi atualizado antes de carregar
            // Isso evita condições de corrida
            const timeoutId = setTimeout(() => {
                // Verifica novamente se ainda é o chat selecionado antes de carregar
                if (selectedConversation) {
                    loadMessages(selectedConversation);
                }
            }, 50);

            // Armazena timeout para limpeza
            (messagesPollingIntervalRef as any).loadTimeout = timeoutId;

            // ✅ Polling ULTRA-RÁPIDO para atualização em tempo real (400ms)
            // Similar ao WhatsApp, verifica novas mensagens constantemente
            let lastPollTime = 0;
            const pollMessages = () => {
                const now = Date.now();
                // ✅ Evita polling muito frequente (mínimo 200ms entre requisições)
                if (now - lastPollTime < 200) {
                    return;
                }
                lastPollTime = now;
                
                if (selectedConversation) {
                    const currentChat = selectedConversation;
                    // ✅ Não bloqueia - permite polling contínuo mesmo se houver requisição em andamento
                    loadMessages(currentChat, true).catch((err) => {
                        // Log silencioso para não poluir o console
                        if (process.env.NODE_ENV === 'development') {
                            console.warn('Erro no polling de mensagens (continuando):', err);
                        }
                    });
                }
            };

            // ✅ Polling base: 400ms para verificação constante e em tempo real
            messagesPollingIntervalRef.current = setInterval(pollMessages, 400);
            
            // ✅ Polling adicional ULTRA-RÁPIDO quando há atividade recente
            // Verifica a cada 200ms se houve mensagem recebida nos últimos 20 segundos
            const fastPollingCheck = setInterval(() => {
                const now = Date.now();
                const timeSinceLastInbound = now - lastInboundMessageTimeRef.current;
                
                // Se houve mensagem recebida nos últimos 20 segundos, faz polling extra
                if (timeSinceLastInbound < 20000 && selectedConversation) {
                    pollMessages();
                }
            }, 200);
            
            // Armazena referência para limpeza
            (messagesPollingIntervalRef as any).fastCheck = fastPollingCheck;
        } else {
            // Se não há conversa selecionada, limpa as mensagens
            setMessages([]);
        }

        return () => {
            // ✅ Limpa timeout de carga se existir
            if ((messagesPollingIntervalRef as any).loadTimeout) {
                clearTimeout((messagesPollingIntervalRef as any).loadTimeout);
                (messagesPollingIntervalRef as any).loadTimeout = null;
            }
            
            if (messagesPollingIntervalRef.current) {
                clearInterval(messagesPollingIntervalRef.current);
                messagesPollingIntervalRef.current = null;
            }
            // Limpa polling rápido adicional
            if ((messagesPollingIntervalRef as any).fastCheck) {
                clearInterval((messagesPollingIntervalRef as any).fastCheck);
                (messagesPollingIntervalRef as any).fastCheck = null;
            }
            if (fastPollingTimeoutRef.current) {
                clearTimeout(fastPollingTimeoutRef.current);
                fastPollingTimeoutRef.current = null;
            }
            
            // ✅ Limpa mensagens ao desmontar ou trocar de conversa
            setMessages([]);
            isLoadingMessagesRef.current = false;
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

    const loadConversations = async (silent: boolean = false, retryCount: number = 0) => {
        const MAX_RETRIES = 5; // ✅ Aumenta tentativas para 5
        const RETRY_DELAY = 500; // ✅ Delay curto entre tentativas: 500ms
        
        try {
            // Só mostra loading na primeira carga, não nas atualizações de polling
            if (!silent) {
                setLoading(true);
            }
            
            // ✅ Busca agressiva sem timeout
            const startTime = Date.now();
            const res = await fetch('/api/whatsapp/chats', {
                cache: 'no-store',
                headers: {
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'Pragma': 'no-cache',
                },
            });
            const fetchDuration = Date.now() - startTime;
            
            if (!silent || retryCount > 0) {
                console.log(`[Chat] Resposta recebida em ${fetchDuration}ms, status: ${res.status}, tentativa: ${retryCount + 1}`);
            }
            
            if (res.ok) {
                const data = await res.json();
                
                // ✅ Garante que chats é um array
                const chatsArray = Array.isArray(data.chats) ? data.chats : [];
                
                // ✅ Se recebeu chats, processa normalmente
                if (chatsArray.length > 0) {
                    // ✅ Marca que tem chats e reseta contador de retry
                    hasChatsRef.current = true;
                    retryAttemptsRef.current = 0;
                } else if (retryCount < MAX_RETRIES) {
                    // ✅ Se não recebeu chats e ainda tem tentativas, tenta novamente
                    console.warn(`[Chat] Nenhum chat recebido (tentativa ${retryCount + 1}/${MAX_RETRIES}). Tentando novamente em ${RETRY_DELAY}ms...`);
                    retryAttemptsRef.current = retryCount + 1;
                    
                    // ✅ Retry rápido
                    setTimeout(() => {
                        loadConversations(silent, retryCount + 1);
                    }, RETRY_DELAY);
                    return;
                } else {
                    // ✅ Reset contador após todas as tentativas
                    retryAttemptsRef.current = 0;
                }
                
                if (!silent || chatsArray.length > 0) {
                    console.log(`[Chat] Dados recebidos:`, {
                        chatsCount: chatsArray.length,
                        message: data.message,
                        tentativa: retryCount + 1,
                    });
                }
                
                if (chatsArray.length === 0 && !silent) {
                    console.warn(`[Chat] Nenhum chat recebido após ${retryCount + 1} tentativas. Mensagem: ${data.message || 'N/A'}`);
                }
                
                const newChats = chatsArray.map((chat: Conversation) => {
                    // Normaliza lastMessageTime para sempre ser Date ou undefined
                    if (chat.lastMessageTime) {
                        if (typeof chat.lastMessageTime === 'string') {
                            chat.lastMessageTime = new Date(chat.lastMessageTime);
                        } else if (typeof chat.lastMessageTime === 'number') {
                            chat.lastMessageTime = new Date(chat.lastMessageTime);
                        }
                        // Se já for Date, mantém como está
                    }
                    return chat;
                });
                
                if (!silent && newChats.length > 0) {
                    console.log(`[Chat] ${newChats.length} chats processados e prontos para exibição`);
                    hasChatsRef.current = true; // ✅ Marca que tem chats
                }
                
                // Preserva a conversa selecionada e atualiza inteligentemente
                setConversations((prevConversations) => {
                    // Se é a primeira carga, retorna diretamente
                    if (prevConversations.length === 0) {
                        if (newChats.length > 0) {
                            hasChatsRef.current = true; // ✅ Marca que tem chats
                        }
                        return newChats;
                    }
                    
                    // Cria um mapa das conversas antigas para comparação
                    const prevMap = new Map(prevConversations.map(conv => [conv.id, conv]));
                    
                    // Atualiza conversas existentes e adiciona novas
                    const updatedChats = newChats.map((newChat: Conversation) => {
                        const prevChat = prevMap.get(newChat.id);
                        
                        // Se é uma conversa nova, retorna diretamente
                        if (!prevChat) {
                            return newChat;
                        }
                        
                        // Compara última mensagem para detectar mudanças
                        const lastMessageChanged = 
                            prevChat.lastMessage !== newChat.lastMessage ||
                            prevChat.lastMessageType !== newChat.lastMessageType ||
                            getTimestampValue(prevChat.lastMessageTime) !== getTimestampValue(newChat.lastMessageTime);
                        
                        // Se a última mensagem mudou, atualiza completamente
                        if (lastMessageChanged) {
                            return newChat;
                        }
                        
                        // Se não mudou, preserva a conversa anterior (evita re-render desnecessário)
                        // Mas atualiza campos que podem ter mudado (unreadCount, etc)
                        return {
                            ...prevChat,
                            unreadCount: newChat.unreadCount,
                            archived: newChat.archived,
                            avatar: newChat.avatar,
                            participantName: newChat.participantName,
                        };
                    });
                    
                    // Adiciona conversas novas que não estavam na lista anterior
                    const existingIds = new Set(newChats.map((c: Conversation) => c.id));
                    const newConversations = prevConversations.filter(conv => !existingIds.has(conv.id));
                    
                    // Ordena por última mensagem (mais recente primeiro)
                    const sorted = [...updatedChats, ...newConversations].sort((a, b) => {
                        const timeA = getTimestampValue(a.lastMessageTime);
                        const timeB = getTimestampValue(b.lastMessageTime);
                        return timeB - timeA; // Descendente (mais recente primeiro)
                    });
                    
                    return sorted;
                });
                
                // ✅ Reset contador de erros quando sucesso
                if (consecutiveErrorsRef.current > 0) {
                    consecutiveErrorsRef.current = 0;
                    // Se o intervalo estava aumentado, volta ao normal (1 segundo)
                    if (currentPollingIntervalRef.current > 1000) {
                        currentPollingIntervalRef.current = 1000;
                        // Reinicia o polling com o intervalo normal
                        if (pollingIntervalRef.current) {
                            clearInterval(pollingIntervalRef.current);
                            pollingIntervalRef.current = setInterval(() => {
                                loadConversations(true);
                            }, currentPollingIntervalRef.current);
                        }
                    }
                }
            } else {
                // ✅ Tenta obter mensagem de erro da resposta
                let errorMessage = `Erro HTTP ${res.status}`;
                try {
                    const errorData = await res.json();
                    errorMessage = errorData.message || errorData.error || errorMessage;
                } catch {
                    // Ignora erro ao parsear JSON
                }
                
                console.error(`[Chat] Erro ao buscar conversas: ${errorMessage}`);
                
                // Só limpa a lista se não for modo silencioso
                if (!silent) {
                    setConversations([]);
                    hasChatsRef.current = false; // ✅ Reset ref quando limpa
                }
                handlePollingError();
            }
        } catch (error: any) {
            console.error('[Chat] Erro ao carregar conversas:', {
                message: error?.message,
                name: error?.name,
                stack: error?.stack?.substring(0, 200),
            });
            
            // Só limpa a lista se não for modo silencioso
            if (!silent) {
                setConversations([]);
                hasChatsRef.current = false; // ✅ Reset ref quando limpa
            }
            handlePollingError();
        } finally {
            if (!silent) {
                setLoading(false);
            }
        }
    };

    const handlePollingError = () => {
        consecutiveErrorsRef.current += 1;
        
        // ✅ Backoff menos agressivo: só aumenta intervalo após muitos erros
        if (consecutiveErrorsRef.current >= 5) {
            // Backoff exponencial: 1s -> 2s -> 5s -> 10s (máximo menor)
            const newInterval = Math.min(
                currentPollingIntervalRef.current * 2,
                10000 // ✅ Máximo reduzido para 10 segundos (mais rápido)
            );
            
            // Só atualiza se realmente mudou
            if (newInterval !== currentPollingIntervalRef.current) {
                currentPollingIntervalRef.current = newInterval;
                
                // Reinicia o polling com o novo intervalo
                if (pollingIntervalRef.current) {
                    clearInterval(pollingIntervalRef.current);
                    pollingIntervalRef.current = setInterval(() => {
                        loadConversations(true);
                    }, currentPollingIntervalRef.current);
                }
            }
            
            // Reset contador após ajustar intervalo
            consecutiveErrorsRef.current = 0;
        } else {
            // ✅ Se poucos erros, tenta novamente rapidamente
            setTimeout(() => {
                loadConversations(true, 0);
            }, 1000);
        }
    };

    // ✅ Filtra conversas baseado apenas na busca (removido filtro de arquivadas)
    const filteredConversations = conversations.filter((conv) => {
        // ✅ Ignora chats arquivados completamente
        if (conv.archived === true) {
            return false;
        }
        
        const matchesSearch = searchQuery.trim() === '' || 
            conv.participantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            conv.lastMessage?.toLowerCase().includes(searchQuery.toLowerCase());
        
        return matchesSearch;
    });

    // Função para buscar imagens do banco de dados
    const fetchImagesFromDatabase = async (messageIds: string[]): Promise<Map<string, string>> => {
        if (messageIds.length === 0) return new Map();
        
        try {
            const res = await fetch('/api/whatsapp/images-from-db', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ messageIds }),
            });
            
            if (res.ok) {
                const data = await res.json();
                const imageMap = new Map<string, string>();
                if (data.images) {
                    data.images.forEach((item: { messageId: string; fileUrl: string }) => {
                        if (item.messageId && item.fileUrl) {
                            imageMap.set(item.messageId, item.fileUrl);
                        }
                    });
                }
                return imageMap;
            }
        } catch (error) {
            console.error('Erro ao buscar imagens do banco:', error);
        }
        return new Map();
    };

    const loadMessages = async (conversationId: string, isPolling: boolean = false) => {
        // ✅ CRÍTICO: Verifica PRIMEIRO se o chat ainda está selecionado
        // Se não estiver, cancela imediatamente sem fazer requisição
        if (selectedConversation !== conversationId && !isPolling) {
            if (process.env.NODE_ENV === 'development') {
                console.log(`⚠️ Chat mudou antes do carregamento. Cancelando para ${conversationId}. Chat atual: ${selectedConversation}`);
            }
            return;
        }
        
        // ✅ Em modo polling, permite requisições mais frequentes
        // Apenas bloqueia primeira carga se já estiver carregando
        if (isLoadingMessagesRef.current && !isPolling) return;
        
        // ✅ Em polling, permite requisições paralelas para atualização mais rápida
        // Não bloqueia completamente - permite que múltiplas requisições aconteçam
        // Isso garante que mesmo se uma estiver lenta, a próxima já começa
        if (isPolling) {
            // Em polling, não bloqueia - permite verificação constante
            // O servidor e a API lidam com requisições concorrentes
        } else {
            // Apenas em primeira carga bloqueia completamente
            if (isLoadingMessagesRef.current) return;
        }
        
        try {
            // ✅ Marca como carregando apenas em primeira carga ou se não estiver carregando
            if (!isPolling || !isLoadingMessagesRef.current) {
                isLoadingMessagesRef.current = true;
            }
            
            // ✅ CRÍTICO: Verifica NOVAMENTE se o chat ainda está selecionado antes de processar
            // Isso evita que mensagens de um chat antigo sobrescrevam as do chat atual
            if (selectedConversation !== conversationId && !isPolling) {
                if (process.env.NODE_ENV === 'development') {
                    console.log(`⚠️ Chat mudou durante o carregamento. Ignorando resposta para ${conversationId}`);
                }
                return;
            }
            
            // Busca mensagens do chat via API
            const conv = conversations.find((c) => c.id === conversationId);
            if (!conv) {
                // Se não encontrou a conversa, limpa mensagens
                if (!isPolling) {
                    setMessages([]);
                }
                return;
            }

            // O conversationId já é o chatId (ex: 5511999999999@c.us)
            const chatId = conv.participantId;
            
            // ✅ IMPORTANTE: Normaliza o chatId para garantir formato consistente
            // Garante que sempre tenha @c.us, @g.us ou @lid no final
            const normalizedChatId = chatId.includes('@') ? chatId : `${chatId}@c.us`;
            
            // ✅ IMPORTANTE: Se não está em polling, reseta o cursor para garantir carga completa
            if (!isPolling) {
                lastCursorByChatRef.current[normalizedChatId] = 0;
                // Limpa cursor do chat antigo se houver
                Object.keys(lastCursorByChatRef.current).forEach(key => {
                    if (key !== normalizedChatId) {
                        delete lastCursorByChatRef.current[key];
                    }
                });
            }
            
            const cursor = lastCursorByChatRef.current[normalizedChatId] || 0;
            // ✅ IMPORTANTE: Em modo polling, usa cursor para buscar APENAS mensagens novas
            // Isso é muito mais eficiente e reduz carga no servidor
            const afterParam = isPolling && cursor > 0 ? `&after=${cursor}` : "";
            
            // ✅ Log para debug (apenas em desenvolvimento)
            if (process.env.NODE_ENV === 'development' && isPolling) {
                console.log(`📨 Polling mensagens para chat:`, {
                    conversationId,
                    normalizedChatId,
                    cursor,
                    willFetchNewOnly: cursor > 0
                });
            }
            
            const res = await fetch(
              `/api/whatsapp/messages?chatId=${encodeURIComponent(normalizedChatId)}&amount=50${afterParam}`
            );
            if (res.ok) {
                const data = await res.json();
                
                // ✅ CRÍTICO: Verifica novamente se o chat ainda está selecionado após a requisição
                // Isso evita que mensagens de um chat antigo sejam exibidas após trocar de chat
                if (selectedConversation !== conversationId && !isPolling) {
                    if (process.env.NODE_ENV === 'development') {
                        console.log(`⚠️ Chat mudou durante o processamento. Ignorando mensagens para ${conversationId}. Chat atual: ${selectedConversation}`);
                    }
                    return;
                }
                
                // ✅ CRÍTICO: Verifica se o chatId das mensagens corresponde ao chat selecionado
                // Filtra mensagens que não pertencem ao chat correto ANTES de processar
                if (data.messages && Array.isArray(data.messages) && data.messages.length > 0) {
                    // Verifica se a primeira mensagem pertence ao chat correto
                    const firstMsg = data.messages[0];
                    const msgChatId = firstMsg.chatId || firstMsg.from || firstMsg.to || '';
                    const msgChatIdStr = typeof msgChatId === 'string' 
                        ? msgChatId 
                        : (msgChatId?._serialized || msgChatId?.id || String(msgChatId));
                    const normalizedMsgChatId = msgChatIdStr.includes('@') 
                        ? msgChatIdStr 
                        : `${msgChatIdStr}@c.us`;
                    
                    // Se o chatId da mensagem não corresponde, pode ser que a API retornou mensagens erradas
                    if (normalizedMsgChatId !== normalizedChatId && !isPolling) {
                        if (process.env.NODE_ENV === 'development') {
                            console.warn(`⚠️ Mensagens retornadas não correspondem ao chat selecionado. Esperado: ${normalizedChatId}, Recebido: ${normalizedMsgChatId}`);
                        }
                        // Em primeira carga, se as mensagens não correspondem, limpa e retorna
                        if (!isPolling) {
                            setMessages([]);
                            return;
                        }
                    }
                }

                if (isPolling && (!data.messages || data.messages.length === 0)) {
                    return new Map(); // nada novo
                }

                // ✅ IMPORTANTE: Atualiza cursor sempre que receber resposta da API
                // Isso garante que a próxima verificação busque apenas mensagens novas
                if (data?.cursor && typeof data.cursor === "number") {
                    lastCursorByChatRef.current[normalizedChatId] = data.cursor;
                }
                
                // Primeiro, coleta todos os messageIds de imagens
                const imageMessageIds: string[] = [];
                (data.messages || []).forEach((msg: any) => {
                    const msgType = msg.type || '';
                    const mimeType = msg.mimetype || msg.document?.mimetype || msg.video?.mimetype || msg.audio?.mimetype || msg.image?.mimetype || '';
                    const hasMedia = msgType !== 'chat' && msgType !== 'text' && (
                        msg.hasMedia || 
                        msgType === 'image' || 
                        mimeType.startsWith('image/')
                    );
                    const isFile = msgType === 'document' || 
                        msgType === 'video' || 
                        msgType === 'audio' || 
                        msgType === 'ptt' ||
                        mimeType === 'application/pdf' ||
                        (mimeType.startsWith('application/') && msgType !== 'chat' && msgType !== 'text') ||
                        (mimeType.startsWith('video/') && msgType !== 'chat' && msgType !== 'text') ||
                        (mimeType.startsWith('audio/') && msgType !== 'chat' && msgType !== 'text');
                    const isImage = !isFile && (
                        msgType === 'image' || 
                        msgType === 'sticker' || 
                        mimeType.startsWith('image/') ||
                        isBase64Image(msg.body || '')
                    );
                    
                    if (hasMedia && isImage) {
                        const messageIdStr = typeof msg.id === 'string' ? msg.id : (msg.id?.id || msg.id?._serialized || String(msg.id));
                        if (messageIdStr) {
                            imageMessageIds.push(messageIdStr);
                        }
                    }
                });
                
                // Busca imagens do banco de dados
                const dbImages = await fetchImagesFromDatabase(imageMessageIds);
                
                // ✅ IMPORTANTE: Filtra mensagens que pertencem ao chat correto
                // Verifica se a mensagem pertence ao chatId correto (pode haver mensagens de outros chats)
                const messagesForThisChat = (data.messages || []).filter((msg: any) => {
                    // Extrai o chatId da mensagem
                    const msgChatId = msg.chatId || msg.from || msg.to || '';
                    const msgChatIdStr = typeof msgChatId === 'string' 
                        ? msgChatId 
                        : (msgChatId?._serialized || msgChatId?.id || String(msgChatId));
                    
                    // Normaliza para comparação
                    const normalizedMsgChatId = msgChatIdStr.includes('@') 
                        ? msgChatIdStr 
                        : `${msgChatIdStr}@c.us`;
                    
                    // Se a mensagem não tem chatId explícito, tenta inferir de from/to
                    if (!msgChatIdStr || !msgChatIdStr.includes('@')) {
                        // Para mensagens recebidas, o chatId é o remetente (from)
                        // Para mensagens enviadas, o chatId é o destinatário (to)
                        const inferred = msg.fromMe ? msg.to : msg.from;
                        if (inferred) {
                            const inferredStr = String(inferred);
                            const normalizedInferred = inferredStr.includes('@') 
                                ? inferredStr 
                                : `${inferredStr}@c.us`;
                            return normalizedInferred === normalizedChatId;
                        }
                    }
                    
                    return normalizedMsgChatId === normalizedChatId;
                });
                
                // ✅ Log para debug (apenas em desenvolvimento)
                if (process.env.NODE_ENV === 'development' && messagesForThisChat.length !== (data.messages || []).length) {
                    console.warn(`⚠️ Filtradas ${(data.messages || []).length - messagesForThisChat.length} mensagens que não pertencem ao chat ${normalizedChatId}`);
                }
                
                // Transforma as mensagens do formato wppconnect para o formato esperado
                const formattedMessages: Message[] = messagesForThisChat.map((msg: any) => {
                    const body = msg.body || '';
                    const caption = msg.caption || '';
                    
                    // Detecta se a mensagem tem mídia (imagem, documento, vídeo, áudio, etc.)
                    // IMPORTANTE: não usar hasMedia para mensagens de texto normais
                    const msgType = msg.type || '';
                    const mimeType = msg.mimetype || msg.document?.mimetype || msg.video?.mimetype || msg.audio?.mimetype || msg.image?.mimetype || '';
                    
                    // Só considera hasMedia se for realmente um tipo de mídia
                    const hasMedia = msgType !== 'chat' && msgType !== 'text' && (
                        msg.hasMedia || 
                        msgType === 'image' || 
                        msgType === 'document' || 
                        msgType === 'video' || 
                        msgType === 'audio' || 
                        msgType === 'ptt' || 
                        msgType === 'sticker' ||
                        mimeType.startsWith('image/') ||
                        mimeType.startsWith('video/') ||
                        mimeType.startsWith('audio/') ||
                        mimeType.startsWith('application/')
                    );
                    
                    // Para imagens: apenas usa mediaUrl ou body (base64)
                    // Para arquivos: usa mediaUrl, deprecatedMms3Url, directPath, ou body
                    // deprecatedMms3Url e directPath NÃO funcionam para exibir imagens diretamente
                    const mediaUrl = msg.mediaUrl || msg.media?.url || body;
                    
                    // Verifica se é um arquivo (documento, PDF, APK, etc.) - PRIMEIRO para garantir que PDFs não sejam tratados como imagem
                    const isFile = msgType === 'document' || 
                        msgType === 'video' || 
                        msgType === 'audio' || 
                        msgType === 'ptt' ||
                        mimeType === 'application/pdf' || // PDF sempre é arquivo
                        (mimeType.startsWith('application/') && msgType !== 'chat' && msgType !== 'text') ||
                        (mimeType.startsWith('video/') && msgType !== 'chat' && msgType !== 'text') ||
                        (mimeType.startsWith('audio/') && msgType !== 'chat' && msgType !== 'text');
                    
                    // Verifica se é uma imagem (mas NÃO se for PDF ou outro arquivo)
                    const isImage = !isFile && (
                        msgType === 'image' || 
                        msgType === 'sticker' || 
                        mimeType.startsWith('image/') ||
                        isBase64Image(body)
                    );
                    
                    // Se tem mídia e é imagem, extrai a URL
                    let imageUrl: string | undefined = undefined;
                    let fileUrl: string | undefined = undefined;
                    let text: string = '';
                    
                    if (hasMedia && isImage) {
                        // O WPPConnect retorna msg.id como string (já serializado)
                        const messageIdStr = typeof msg.id === 'string' ? msg.id : (msg.id?.id || msg.id?._serialized || String(msg.id));
                        
                        // PRIMEIRO: Verifica se tem a imagem em alta qualidade no banco
                        if (messageIdStr && dbImages.has(messageIdStr)) {
                            imageUrl = dbImages.get(messageIdStr);
                        } else {
                            // Se não tem no banco, usa a versão do WPPConnect
                        if (mediaUrl && mediaUrl !== body) {
                            imageUrl = mediaUrl.startsWith('data:') ? mediaUrl : convertBase64ToDataUrl(mediaUrl, mimeType || 'image/jpeg');
                        } else if (isBase64Image(body)) {
                            // Se não tem mediaUrl mas o body é imagem, usa o body
                            imageUrl = convertBase64ToDataUrl(body, mimeType || 'image/jpeg');
                            }
                        }
                        // Texto é apenas a caption se houver
                        text = caption || '';
                    } else if (hasMedia && isFile) {
                        // É um arquivo (documento, vídeo, áudio, etc.)
                        // Para arquivos, podemos usar mediaUrl, body (base64), ou deixar vazio para usar messageId no download
                        if (mediaUrl && mediaUrl !== body) {
                            // Se mediaUrl é base64, converte para data URL
                            if (mediaUrl.startsWith('data:')) {
                                fileUrl = mediaUrl;
                            } else if (!isBase64Image(mediaUrl) && mediaUrl.length > 100) {
                                // Se for base64 puro mas não é imagem, converte para data URL
                                fileUrl = convertBase64ToDataUrl(mediaUrl, mimeType || 'application/octet-stream');
                            } else if (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://')) {
                                // URL pública válida
                                fileUrl = mediaUrl;
                            }
                            // Se não for URL válida, deixa fileUrl undefined para usar messageId no download
                        } else if (body && !isBase64Image(body) && body.length > 100) {
                            // Se o body é base64 mas não é imagem, pode ser um arquivo
                            fileUrl = body.startsWith('data:') ? body : convertBase64ToDataUrl(body, mimeType || 'application/octet-stream');
                        }
                        // Se não tiver fileUrl mas tiver messageId, o download usará o endpoint do WPPConnect
                        // Texto é apenas a caption se houver
                        text = caption || '';
                    } else if (hasMedia && !isImage && !isFile) {
                        // Outro tipo de mídia não identificado, tenta tratar como arquivo
                        if (mediaUrl && mediaUrl !== body) {
                            if (mediaUrl.startsWith('data:')) {
                                fileUrl = mediaUrl;
                            } else if (!isBase64Image(mediaUrl) && mediaUrl.length > 100) {
                                fileUrl = convertBase64ToDataUrl(mediaUrl, mimeType || 'application/octet-stream');
                            } else if (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://')) {
                                fileUrl = mediaUrl;
                            }
                        }
                        text = caption || body || '';
                    } else if (isBase64Image(body)) {
                        // Se o body é uma imagem base64, converte para data URL
                        imageUrl = convertBase64ToDataUrl(body, mimeType || 'image/jpeg');
                        // Texto é apenas a caption se houver
                        text = caption || '';
                    } else {
                        // Mensagem de texto normal
                        text = body || caption || '';
                    }
                    
                    // O WPPConnect retorna msg.id como string (já serializado)
                    const messageIdStr = typeof msg.id === 'string' ? msg.id : (msg.id?.id || msg.id?._serialized || String(msg.id));
                    
                    // Define fileType baseado em hasMedia e tipo de mídia
                    // IMPORTANTE: PDFs sempre são 'file', nunca 'image'
                    let fileType: 'image' | 'file' | undefined = undefined;
                    if (hasMedia) {
                        if (isFile) {
                            // Para arquivos (incluindo PDFs), marca como 'file' mesmo sem fileUrl (pode usar messageId)
                            fileType = 'file';
                            // Garante que PDFs não tenham imageUrl
                            if (mimeType === 'application/pdf') {
                                imageUrl = undefined;
                            }
                        } else if (isImage && imageUrl) {
                            fileType = 'image';
                        }
                    }
                    
                    // Define filename para arquivos e imagens
                    let filenameValue: string | undefined = undefined;
                    if (fileType === 'image') {
                        filenameValue = msg.filename || 'Imagem';
                    } else if (fileType === 'file') {
                        filenameValue = msg.filename || 
                            msg.document?.filename || 
                            msg.media?.filename || 
                            'Arquivo';
                    }
                    
                    return {
                        id: messageIdStr || Date.now().toString(),
                        text: text,
                        senderId: msg.fromMe ? parseInt(session?.user?.id || '0') : parseInt(msg.from?.replace('@c.us', '') || '0'),
                        senderName: msg.sender?.pushname || msg.sender?.name || 'Desconhecido',
                        senderRole: msg.fromMe ? session?.user?.role || '' : 'CLIENTE',
                        timestamp: new Date(msg.timestamp * 1000),
                        isRead: msg.ack === 3,
                        imageUrl: imageUrl,
                        fileUrl: fileUrl,
                        fileType: fileType,
                        filename: filenameValue,
                        messageId: (hasMedia && (isFile || isImage)) ? messageIdStr : undefined,
                        mimeType: (hasMedia && mimeType) ? mimeType : undefined,
                    };
                });
                
                // Se estiver em modo polling, só atualiza se houver novas mensagens
                if (isPolling) {
                    // ✅ Verifica se o chat ainda está selecionado antes de atualizar
                    if (selectedConversation !== conversationId) {
                        if (process.env.NODE_ENV === 'development') {
                            console.log(`⚠️ Chat mudou durante polling. Ignorando atualização para ${conversationId}`);
                        }
                        return;
                    }
                    
                    // ✅ VERIFICAÇÃO RÁPIDA: Se a API indicou que não há mensagens novas, retorna imediatamente
                    // Isso evita processamento desnecessário
                    if (data.hasNewMessages === false || (formattedMessages.length === 0 && data.cursor)) {
                        // Atualiza apenas o cursor para próxima verificação
                        if (data.cursor) {
                            lastCursorByChatRef.current[normalizedChatId] = data.cursor;
                        }
                        return; // Não há mensagens novas, não atualiza o estado
                    }
                    
                    setMessages((prev) => {
                      // ✅ Verifica novamente antes de fazer merge
                      if (selectedConversation !== conversationId) {
                          return prev;
                      }
                      
                      // ✅ Detecção otimizada de novas mensagens
                      // Cria um Set com IDs e timestamps das mensagens existentes para busca O(1)
                      const prevIds = new Set(prev.map((m) => m.id));
                      const prevTimestamps = new Set(prev.map((m) => m.timestamp.getTime()));
                      
                      // Filtra mensagens que são realmente novas
                      // Uma mensagem é nova se:
                      // 1. Não tem o ID nas mensagens anteriores
                      // 2. E não tem o timestamp nas mensagens anteriores (evita duplicatas)
                      const onlyNew = formattedMessages.filter((m) => {
                          const msgId = m.id;
                          const msgTimestamp = m.timestamp.getTime();
                          return !prevIds.has(msgId) && !prevTimestamps.has(msgTimestamp);
                      });
                  
                      // ✅ Se não há mensagens novas, retorna o estado anterior SEM fazer merge
                      // Isso é crucial para performance e evita re-renders desnecessários
                      if (onlyNew.length === 0) {
                          // Atualiza cursor mesmo sem mensagens novas para próxima verificação
                          if (data.cursor) {
                              lastCursorByChatRef.current[normalizedChatId] = data.cursor;
                          }
                          return prev;
                      }
                  
                      // ✅ IMPORTANTE: Detecta mensagens recebidas (não enviadas por você) para ativar polling rápido
                      // Isso é crucial para pegar respostas da IA em tempo real
                      const receivedMessages = onlyNew.filter((m) => {
                          // Mensagem recebida = não foi enviada por você (senderId diferente do seu)
                          const currentUserId = parseInt(session?.user?.id || '0');
                          return m.senderId !== currentUserId;
                      });
                      
                      if (receivedMessages.length > 0) {
                          // ✅ Ativa polling rápido quando detecta mensagem recebida
                          // Isso garante que a resposta da IA apareça rapidamente
                          const now = Date.now();
                          lastInboundMessageTimeRef.current = now;
                          
                          // Força uma atualização rápida após 500ms para pegar resposta da IA
                          if (fastPollingTimeoutRef.current) {
                              clearTimeout(fastPollingTimeoutRef.current);
                          }
                          
                          // ✅ Polling ULTRA-AGESSIVO após mensagem recebida: 200ms, 400ms, 600ms, 1s, 2s
                          // Isso garante que a resposta da IA apareça quase instantaneamente
                          const fastPollingTimes = [200, 400, 600, 1000, 2000];
                          fastPollingTimes.forEach((delay) => {
                              setTimeout(() => {
                                  if (selectedConversation === conversationId) {
                                      // Não verifica isLoadingMessagesRef aqui - força atualização
                                      loadMessages(selectedConversation, true).catch(() => {
                                          // Ignora erros silenciosamente
                                      });
                                  }
                              }, delay);
                          });
                      }
                  
                      // ✅ Merge inteligente: combina mensagens antigas e novas, ordena por timestamp
                      const merged = [...prev, ...onlyNew].sort(
                        (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
                      );
                  
                      // ✅ Remove duplicatas por ID (caso haja alguma)
                      const uniqueMessages = merged.filter((msg, index, self) => 
                          index === self.findIndex((m) => m.id === msg.id)
                      );
                  
                      // ✅ Atualiza cursor para próxima verificação
                      if (data.cursor) {
                          lastCursorByChatRef.current[normalizedChatId] = data.cursor;
                      }
                  
                      // ✅ Scroll automático se o usuário estiver no final E houver novas mensagens
                      if (isUserAtBottomRef.current && onlyNew.length > 0) {
                        // Usa requestAnimationFrame para scroll mais suave e imediato
                        requestAnimationFrame(() => {
                            setTimeout(() => scrollToBottom(), 50); // Reduzido para 50ms para resposta mais rápida
                        });
                      }
                  
                      // ✅ Log para debug (apenas em desenvolvimento)
                      if (process.env.NODE_ENV === 'development') {
                          console.log(`✅ ${onlyNew.length} nova(s) mensagem(ns) adicionada(s) ao chat ${conversationId}`);
                      }
                  
                      return uniqueMessages;
                    });
                  
                    return;
                  }
                   else {
                    // Primeira carga ou recarga manual - sempre atualiza
                    // ✅ CRÍTICO: Verifica novamente se o chat ainda está selecionado antes de atualizar
                    if (selectedConversation !== conversationId) {
                        if (process.env.NODE_ENV === 'development') {
                            console.log(`⚠️ Chat mudou antes de atualizar mensagens. Ignorando para ${conversationId}. Chat atual: ${selectedConversation}`);
                        }
                        // Limpa mensagens se o chat mudou
                        setMessages([]);
                        return;
                    }
                    
                    // ✅ CRÍTICO: Garante que as mensagens pertencem ao chat correto antes de exibir
                    // Filtra novamente para garantir (dupla verificação)
                    const verifiedMessages = formattedMessages.filter((msg) => {
                        // Verifica se a mensagem pertence ao chat correto
                        const msgChatId = msg.senderId.toString();
                        const conv = conversations.find((c) => c.id === conversationId);
                        if (!conv) return false;
                        
                        // Para mensagens recebidas, o senderId deve corresponder ao participantId
                        // Para mensagens enviadas, já sabemos que são do usuário atual
                        const currentUserId = parseInt(session?.user?.id || '0');
                        if (msg.senderId === currentUserId) {
                            // Mensagem enviada - sempre válida para o chat selecionado
                            return true;
                        }
                        
                        // Mensagem recebida - verifica se o senderId corresponde ao chat
                        const chatParticipantId = conv.participantId?.replace('@c.us', '') || '';
                        return msgChatId === chatParticipantId || msgChatId.includes(chatParticipantId) || chatParticipantId.includes(msgChatId);
                    });
                    
                    // ✅ Detecta mensagens recebidas na primeira carga também
                    const currentUserId = parseInt(session?.user?.id || '0');
                    const receivedMessages = verifiedMessages.filter((m) => m.senderId !== currentUserId);
                    if (receivedMessages.length > 0) {
                        const now = Date.now();
                        lastInboundMessageTimeRef.current = now;
                    }
                    
                    // ✅ Só atualiza se houver mensagens válidas ou se for para limpar
                    setMessages(verifiedMessages);
                    lastMessageCountRef.current = verifiedMessages.length;
                    if (verifiedMessages.length > 0) {
                        lastMessageTimestampRef.current = verifiedMessages[verifiedMessages.length - 1].timestamp;
                    }
                }
            } else {
                if (!isPolling) {
                    setMessages([]);
                }
            }
        } catch (error: any) {
            // ✅ Tratamento de erro melhorado - não quebra o polling
            const errorMessage = error?.message || String(error);
            
            // Se for timeout, apenas loga e continua (não quebra o polling)
            if (errorMessage.includes('Timeout') || errorMessage.includes('timeout')) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`⚠️ Timeout ao carregar mensagens para ${conversationId}. Continuando polling...`);
                }
                // Não limpa mensagens em caso de timeout durante polling
                if (!isPolling) {
                    // Apenas limpa se não estiver em polling e for primeira carga
                    setMessages([]);
                }
            } else {
                // Para outros erros, loga normalmente
                console.error('Erro ao carregar mensagens:', error);
                if (!isPolling) {
                    setMessages([]);
                }
            }
        } finally {
            // ✅ Libera o bloqueio rapidamente para permitir próximo polling
            // Usa timeout mínimo para garantir que a requisição terminou
            setTimeout(() => {
                isLoadingMessagesRef.current = false;
            }, isPolling ? 50 : 0); // Em polling, libera mais rápido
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
                const errorMessage = errorData.error || 'Erro ao enviar mensagem';
                
                // Se o erro for sobre mensagem não encontrada, não é crítico
                // A mensagem foi enviada, apenas o ID não está disponível
                if (errorMessage.includes('not found') || errorMessage.includes('não encontrada')) {
                    console.log('⚠️ Mensagem enviada, mas ID não disponível:', errorMessage);
                    // Continua o fluxo normalmente, apenas sem o messageId
                } else {
                    throw new Error(errorMessage);
                }
            }

            const responseData = await res.json().catch(() => ({}));
            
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

            // ✅ Atualiza imediatamente a lista de conversas
            setTimeout(() => {
                loadConversations(true); // Atualização silenciosa
            }, 300);

            // ✅ Recarrega as mensagens mais rapidamente para ver a resposta (se houver)
            // Usa um delay menor para atualização mais rápida
            setTimeout(() => {
                if (selectedConversation) {
                    loadMessages(selectedConversation, false).catch(() => {
                        // Ignora erros silenciosamente - o polling vai pegar depois
                    });
                }
            }, 500);
            
            // ✅ Força uma atualização adicional após 2 segundos para pegar respostas rápidas
            setTimeout(() => {
                if (selectedConversation) {
                    loadMessages(selectedConversation, true).catch(() => {
                        // Ignora erros silenciosamente
                    });
                }
            }, 2000);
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

    const handleFileClick = () => {
        fileInputRef.current?.click();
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

    // Função helper para obter extensão do mimetype
    const getExtensionFromMimeType = (mimeType: string): string => {
        const mimeMap: { [key: string]: string } = {
            'application/pdf': 'pdf',
            'application/vnd.android.package-archive': 'apk',
            'application/zip': 'zip',
            'application/x-rar-compressed': 'rar',
            'application/x-7z-compressed': '7z',
            'application/msword': 'doc',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
            'application/vnd.ms-excel': 'xls',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
            'application/vnd.ms-powerpoint': 'ppt',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
            'audio/mpeg': 'mp3',
            'audio/wav': 'wav',
            'audio/ogg': 'ogg',
            'video/mp4': 'mp4',
            'video/avi': 'avi',
            'video/quicktime': 'mov',
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/gif': 'gif',
            'image/webp': 'webp',
        };
        return mimeMap[mimeType] || 'bin';
    };

    // Função helper para garantir que o filename tenha extensão
    const ensureFileExtension = (filename: string, mimeType?: string): string => {
        // Se já tem extensão, retorna como está
        if (filename.includes('.')) {
            return filename;
        }
        
        // Se tem mimetype, adiciona extensão baseada nele
        if (mimeType) {
            const ext = getExtensionFromMimeType(mimeType);
            return `${filename}.${ext}`;
        }
        
        // Fallback
        return `${filename}.bin`;
    };

    // Função para fazer download de arquivos
    const handleDownloadFile = async (fileUrl: string | undefined, filename: string, messageId?: string, mimeType?: string) => {
        try {
            // Garante que o filename tenha extensão
            const finalFilename = ensureFileExtension(filename || 'arquivo', mimeType);
            
            // Se tiver fileUrl válido (data URL ou URL pública)
            if (fileUrl) {
                if (fileUrl.startsWith('data:')) {
                    // Se for data URL, converte para blob e faz download
                    const response = await fetch(fileUrl);
                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = finalFilename;
                    a.style.display = 'none';
                    document.body.appendChild(a);
                    a.click();
                    // Aguarda um pouco antes de revogar a URL (importante para alguns navegadores)
                    setTimeout(() => {
                        window.URL.revokeObjectURL(url);
                        document.body.removeChild(a);
                    }, 100);
                    toast.success('Download iniciado!');
                    return;
                } else if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
                    // Se for URL do Firebase Storage, usa API proxy para evitar CORS
                    if (fileUrl.includes('storage.googleapis.com')) {
                        try {
                            const downloadRes = await fetch('/api/whatsapp/download-file', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                },
                                body: JSON.stringify({ 
                                    fileUrl: fileUrl,
                                    filename: finalFilename
                                }),
                            });

                            if (!downloadRes.ok) {
                                const errorData = await downloadRes.json().catch(() => ({}));
                                throw new Error(errorData.error || 'Erro ao baixar arquivo');
                            }

                            const blob = await downloadRes.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = finalFilename;
                            a.style.display = 'none';
                            document.body.appendChild(a);
                            a.click();
                            setTimeout(() => {
                                window.URL.revokeObjectURL(url);
                                document.body.removeChild(a);
                            }, 100);
                            toast.success('Download iniciado!');
                            return;
                        } catch (fetchError) {
                            console.error('Erro ao baixar via API proxy:', fetchError);
                            throw new Error(fetchError instanceof Error ? fetchError.message : 'Erro ao baixar arquivo do Firebase Storage');
                        }
                    } else {
                        // Se for URL pública de outra origem, faz download direto via fetch
                        try {
                            const response = await fetch(fileUrl);
                            if (!response.ok) {
                                throw new Error('Erro ao baixar arquivo');
                            }
                            const blob = await response.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = finalFilename;
                            a.style.display = 'none';
                            document.body.appendChild(a);
                            a.click();
                            setTimeout(() => {
                                window.URL.revokeObjectURL(url);
                                document.body.removeChild(a);
                            }, 100);
                            toast.success('Download iniciado!');
                            return;
                        } catch (fetchError) {
                            // Se fetch falhar, tenta download direto como fallback
                            console.warn('Erro ao baixar via fetch, tentando download direto:', fetchError);
                            const a = document.createElement('a');
                            a.href = fileUrl;
                            a.download = finalFilename;
                            a.target = '_blank';
                            a.style.display = 'none';
                            document.body.appendChild(a);
                            a.click();
                            setTimeout(() => {
                                document.body.removeChild(a);
                            }, 100);
                            toast.success('Download iniciado!');
                            return;
                        }
                    }
                }
            }

            // Se não tiver fileUrl válido mas tiver messageId, tenta usar a API do WPPConnect
            if (messageId) {
                try {
                    const res = await fetch('/api/whatsapp/download-media', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ messageId: String(messageId) }),
                    });

                    if (!res.ok) {
                        const errorData = await res.json().catch(() => ({}));
                        const errorMessage = errorData.error || 'Erro ao baixar arquivo';
                        // Se a mensagem não foi encontrada (404 ou mensagem de erro específica), informa ao usuário
                        if (res.status === 404 || 
                            errorMessage.includes('não encontrada') || 
                            errorMessage.includes('not found') ||
                            errorMessage.includes('não estar mais disponível')) {
                            throw new Error('Arquivo não encontrado. Ele pode ter sido removido ou não estar mais disponível no WhatsApp.');
                        }
                        // Para outros erros, mostra a mensagem de erro original
                        throw new Error(errorMessage || 'Erro ao baixar arquivo');
                    }

                    const data = await res.json();
                    
                    // Se vier do banco de dados (tem fileUrl), usa API proxy para evitar CORS
                    if (data.fromDatabase && data.fileUrl) {
                        // Usa API proxy para fazer download (resolve problemas de CORS)
                        try {
                            const downloadRes = await fetch('/api/whatsapp/download-file', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                },
                                body: JSON.stringify({ 
                                    fileUrl: data.fileUrl,
                                    filename: data.filename || finalFilename
                                }),
                            });

                            if (!downloadRes.ok) {
                                throw new Error('Erro ao baixar arquivo');
                            }

                            const blob = await downloadRes.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = ensureFileExtension(data.filename || finalFilename, data.mimeType || mimeType);
                            a.style.display = 'none';
                            document.body.appendChild(a);
                            a.click();
                            setTimeout(() => {
                                window.URL.revokeObjectURL(url);
                                document.body.removeChild(a);
                            }, 100);
                            toast.success('Download iniciado!');
                            return;
                        } catch (fetchError) {
                            throw new Error('Erro ao baixar arquivo do Firebase Storage');
                        }
                    }
                    
                    // Se não veio do banco, usa base64 (WPPConnect)
                    // Verifica se temos base64 válido
                    if (!data.base64) {
                        throw new Error('Dados do arquivo não disponíveis');
                    }
                    
                    // Converte base64 para blob e faz download
                    const base64Data = data.base64;
                    const fileMimeType = data.mimetype || mimeType || 'application/octet-stream';
                    const byteCharacters = atob(base64Data);
                    const byteNumbers = new Array(byteCharacters.length);
                    for (let i = 0; i < byteCharacters.length; i++) {
                        byteNumbers[i] = byteCharacters.charCodeAt(i);
                    }
                    const byteArray = new Uint8Array(byteNumbers);
                    const blob = new Blob([byteArray], { type: fileMimeType });
                    
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = ensureFileExtension(finalFilename, fileMimeType);
                    a.style.display = 'none';
                    document.body.appendChild(a);
                    a.click();
                    // Aguarda um pouco antes de revogar a URL (importante para alguns navegadores)
                    setTimeout(() => {
                        window.URL.revokeObjectURL(url);
                        document.body.removeChild(a);
                    }, 100);
                    toast.success('Download iniciado!');
                    return;
                } catch (downloadError) {
                    // Se falhar o download via messageId, mostra erro específico
                    console.error('Erro ao baixar via messageId:', downloadError);
                    throw downloadError;
                }
            }

            throw new Error('URL do arquivo não disponível');
        } catch (error) {
            console.error('Erro ao fazer download:', error);
            toast.error(error instanceof Error ? error.message : 'Erro ao fazer download do arquivo');
        }
    };

    // Função para obter ícone baseado na extensão do arquivo
    const getFileIcon = (filename: string) => {
        const ext = filename.split('.').pop()?.toLowerCase();
        switch (ext) {
            case 'pdf':
                return '📄';
            case 'doc':
            case 'docx':
                return '📝';
            case 'xls':
            case 'xlsx':
                return '📊';
            case 'ppt':
            case 'pptx':
                return '📽️';
            case 'zip':
            case 'rar':
            case '7z':
                return '📦';
            case 'apk':
                return '📱';
            case 'mp3':
            case 'wav':
            case 'ogg':
                return '🎵';
            case 'mp4':
            case 'avi':
            case 'mov':
                return '🎬';
            default:
                return '📎';
        }
    };

    // Função para formatar tamanho do arquivo (se disponível)
    const formatFileSize = (bytes?: number): string => {
        if (!bytes) return '';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    // Função para carregar imagem em alta qualidade usando messageId
    const loadHighQualityImage = async (messageId: string, currentImageUrl: string, chatId?: string): Promise<string | null> => {
        // Validação: se não tem messageId válido, retorna null
        if (!messageId || messageId.trim() === '') {
            return null;
        }

        // Se já está no cache, retorna
        if (highQualityImages.has(messageId)) {
            return highQualityImages.get(messageId) || null;
        }

        // Se a imagem atual já é uma URL do Firebase ou parece ser de alta qualidade, não precisa carregar
        if (currentImageUrl.startsWith('https://storage.googleapis.com') || 
            currentImageUrl.startsWith('https://') || 
            currentImageUrl.startsWith('http://')) {
            // Adiciona ao cache para evitar tentativas futuras
            const newCache = new Map(highQualityImages).set(messageId, currentImageUrl);
            setHighQualityImages(newCache);
            saveImageCacheToStorage(newCache);
            return currentImageUrl;
        }

        try {
            const res = await fetch('/api/whatsapp/download-media', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ messageId: String(messageId) }),
            });

            if (!res.ok) {
                // Se for erro 404 (mensagem não encontrada), não tenta mais para este messageId
                if (res.status === 404) {
                    // Marca como tentado para não tentar novamente
                    setHighQualityImages(prev => new Map(prev).set(messageId, currentImageUrl));
                    return null;
                }
                return null;
            }

            const data = await res.json();
            
            // Verifica se há erro na resposta (mesmo com status 200)
            if (data.error || data.status === false) {
                // Se a mensagem não foi encontrada, marca como tentado
                if (data.error?.includes('not found') || 
                    data.error?.includes('não encontrada') ||
                    data.reason === 'message_not_found') {
                    setHighQualityImages(prev => new Map(prev).set(messageId, currentImageUrl));
                    return null;
                }
                return null;
            }
            
            // Se veio do banco de dados com fileUrl, usa ele
            if (data.fromDatabase && data.fileUrl) {
                const newCache = new Map(highQualityImages).set(messageId, data.fileUrl);
                setHighQualityImages(newCache);
                saveImageCacheToStorage(newCache);
                return data.fileUrl;
            }
            
            // Se tem base64, salva no banco e retorna a URL do Firebase
            if (data.base64) {
                const mimeType = data.mimetype || 'image/jpeg';
                
                    // Salva a imagem no banco de dados
                    try {
                        const saveRes = await fetch('/api/whatsapp/save-image', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                                messageId: messageId,
                                base64: data.base64,
                                mimeType: mimeType,
                                filename: 'imagem.jpg',
                                chatId: chatId,
                            }),
                        });
                    
                    if (saveRes.ok) {
                        const saveData = await saveRes.json();
                        if (saveData.fileUrl) {
                            // Usa a URL do Firebase salva no banco
                            const newCache = new Map(highQualityImages).set(messageId, saveData.fileUrl);
                            setHighQualityImages(newCache);
                            saveImageCacheToStorage(newCache);
                            return saveData.fileUrl;
                        }
                    }
                } catch (saveError) {
                    console.error('Erro ao salvar imagem no banco:', saveError);
                }
                
                // Se falhar ao salvar no banco, usa data URL como fallback
                const dataUrl = `data:${mimeType};base64,${data.base64}`;
                const newCache = new Map(highQualityImages).set(messageId, dataUrl);
                setHighQualityImages(newCache);
                saveImageCacheToStorage(newCache);
                return dataUrl;
            }

            return null;
        } catch (error) {
            // Erro silencioso - não loga para evitar spam no console
            // Apenas retorna null para usar a imagem original
            return null;
        }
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

    // Verifica se é cliente e bloqueia acesso
    const normalizedRole = session?.user?.role 
        ? (typeof session.user.role === 'string' ? session.user.role.trim().toUpperCase() : String(session.user.role).trim().toUpperCase())
        : null;
    
    if (normalizedRole === 'CLIENTE') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="bg-destructive/10 border-2 border-destructive rounded-lg p-8 max-w-md mx-4">
                    <div className="flex items-center gap-3 mb-4">
                        <AlertCircle className="h-6 w-6 text-destructive" />
                        <h2 className="text-2xl font-bold text-destructive">Acesso Negado</h2>
                    </div>
                    <p className="text-destructive/90 mb-2">
                        Você não tem permissão para acessar esta página.
                    </p>
                    <p className="text-sm text-muted-foreground mb-6">
                        Esta página é restrita apenas para administradores e prestadores de serviço.
                    </p>
                    <Button
                        onClick={() => {
                            if (typeof window !== 'undefined') {
                                window.location.href = '/eventtimeline';
                            }
                        }}
                        variant="destructive"
                        className="w-full"
                    >
                        Voltar
                    </Button>
                </div>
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
                                    Conversas
                                </h2>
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
                                            onClick={() => {
                                                // ✅ CRÍTICO: Limpa mensagens imediatamente ao clicar em nova conversa
                                                // Isso evita que mensagens antigas apareçam enquanto carrega as novas
                                                if (selectedConversation !== conv.id) {
                                                    setMessages([]);
                                                    isLoadingMessagesRef.current = false;
                                                }
                                                setSelectedConversation(conv.id);
                                            }}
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
                                                        {formatLastMessagePreview(conv) && (
                                                            <p className={`text-sm truncate flex-1 min-w-0 ${
                                                                conv.unreadCount > 0 
                                                                    ? 'text-foreground font-medium' 
                                                                    : 'text-muted-foreground'
                                                            }`} 
                                                            title={conv.lastMessage || formatLastMessagePreview(conv)}>
                                                                {formatLastMessagePreview(conv)}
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
                    <div className="flex-1 flex flex-col bg-[#efeae2]">
                        {selectedConversation ? (
                            <>
                                {/* Cabeçalho do Chat */}
                                <div className="px-4 py-3 border-b border-[#e4e6eb] bg-white flex items-center justify-between">
                                    {/* Lado esquerdo: avatar + nome */}
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-10 w-10">
                                            {conversations.find((c) => c.id === selectedConversation)?.avatar ? (
                                                <AvatarImage 
                                                    src={conversations.find((c) => c.id === selectedConversation)!.avatar!}
                                                    alt={
                                                        conversations.find((c) => c.id === selectedConversation)
                                                            ?.participantName || 'Usuário'
                                                    }
                                                    className="object-cover"
                                                />
                                            ) : null}
                                            <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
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
                                            <p className="font-medium text-[#111b21] text-[16px]">
                                                {conversations.find(
                                                    (c) => c.id === selectedConversation
                                                )?.participantName || 'Usuário'}
                                            </p>
                                            <p className="text-xs text-[#667781]">
                                                {conversations.find(
                                                    (c) => c.id === selectedConversation
                                                )?.participantRole || ''}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Lado direito: botão Modo IA */}
                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            onClick={toggleAiMode}
                                            disabled={isTogglingAI || !selectedConversation}
                                            variant={isAiEnabledForSelected ? "default" : "outline"}
                                            className={`relative h-10 px-5 rounded-full font-medium transition-all duration-300 ease-in-out transform ${
                                                isAiEnabledForSelected
                                                    ? "bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 text-white hover:from-purple-700 hover:via-pink-700 hover:to-purple-700 shadow-lg shadow-purple-500/50 hover:shadow-purple-500/70 hover:scale-105 active:scale-95"
                                                    : "border-2 border-[#e4e6eb] text-[#111b21] bg-white hover:bg-gradient-to-r hover:from-purple-50 hover:via-pink-50 hover:to-purple-50 hover:border-purple-300 hover:scale-105 active:scale-95"
                                            } ${
                                                isTogglingAI ? "opacity-70 cursor-wait" : ""
                                            }`}
                                            title={
                                                isTogglingAI
                                                    ? "Processando..."
                                                    : isAiEnabledForSelected
                                                    ? "Desativar Modo IA"
                                                    : "Ativar Modo IA"
                                            }
                                        >
                                            {isTogglingAI ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                                    <span className="text-sm">Processando...</span>
                                                </div>
                                            ) : isAiEnabledForSelected ? (
                                                <div className="flex items-center gap-2">
                                                    <Sparkles className="h-4 w-4 animate-pulse" />
                                                    <span className="text-sm font-semibold">IA:ON</span>
                                                    <div className="absolute -top-1 -right-1 h-3 w-3 bg-green-400 rounded-full animate-ping" />
                                                    <div className="absolute -top-1 -right-1 h-3 w-3 bg-green-500 rounded-full" />
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <Zap className="h-4 w-4 transition-transform hover:rotate-12" />
                                                    <span className="text-sm font-semibold">IA:OFF</span>
                                                </div>
                                            )}
                                        </Button>
                                    </div>
                                </div>


                                {/* Mensagens */}
                                <div className="flex-1 overflow-y-auto px-4 py-2 bg-[#efeae2]">
                                    {messages.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full text-center text-[#667781]">
                                            <div className="mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                                                <Phone className="h-8 w-8 text-primary/60" />
                                            </div>
                                            <p className="text-lg font-medium mb-2 text-[#111b21]">
                                                Nenhuma mensagem ainda
                                            </p>
                                            <p className="text-sm text-[#667781]">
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
                                                    className={`flex mb-1 ${
                                                        isOwnMessage
                                                            ? 'justify-end'
                                                            : 'justify-start'
                                                    }`}
                                                >
                                                    <div
                                                        className={`${message.imageUrl ? 'max-w-[65%]' : 'max-w-[65%]'} ${message.imageUrl ? '' : 'px-2 py-1.5'} ${message.imageUrl ? '' : 'min-w-0'} ${
                                                            isOwnMessage
                                                                ? 'bg-primary text-primary-foreground rounded-lg rounded-br-md'
                                                                : 'bg-white text-[#111b21] rounded-lg rounded-bl-md shadow-sm'
                                                        }`}
                                                        style={message.imageUrl ? { padding: '4px', minWidth: 'auto' } : undefined}
                                                    >
                                                        {!isOwnMessage && (
                                                            <p className="text-xs font-semibold mb-0.5 text-primary">
                                                                {message.senderName}
                                                            </p>
                                                        )}
                                                        
                                                        {/* Renderiza imagem se houver (mas NÃO se for PDF ou arquivo) */}
                                                        {message.imageUrl && message.fileType !== 'file' && (
                                                            <ImageMessage 
                                                                message={message}
                                                                onImageClick={(url) => setSelectedImage(url)}
                                                                loadHighQualityImage={loadHighQualityImage}
                                                                highQualityImages={highQualityImages}
                                                                chatId={conversations.find((c) => c.id === selectedConversation)?.participantId}
                                                                />
                                                        )}
                                                        
                                                        {/* Renderiza arquivo se houver (e não for imagem) */}
                                                        {message.fileType === 'file' && !message.imageUrl && (
                                                            <div 
                                                                className="mb-2 p-3 rounded-lg bg-background/60 border border-border/50 hover:bg-background/80 transition-colors cursor-pointer"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDownloadFile(message.fileUrl, message.filename || 'arquivo', message.messageId, message.mimeType);
                                                                }}
                                                                title="Clique para baixar o arquivo"
                                                            >
                                                                <div className="flex items-center gap-3">
                                                                    <div className="flex-shrink-0 text-2xl">
                                                                        {getFileIcon(message.filename || 'arquivo')}
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-sm font-medium text-foreground truncate">
                                                                            {message.filename || 'Arquivo'}
                                                                        </p>
                                                                        <p className="text-xs text-muted-foreground">
                                                                            Clique para baixar
                                                                        </p>
                                                                    </div>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleDownloadFile(message.fileUrl, message.filename || 'arquivo', message.messageId, message.mimeType);
                                                                        }}
                                                                        className="flex-shrink-0 hover:bg-primary/10 hover:text-primary transition-colors"
                                                                        title="Baixar arquivo"
                                                                    >
                                                                        <Download className="h-4 w-4" />
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        )}
                                                        
                                                        {/* Renderiza texto da mensagem se houver (caption da imagem ou texto normal) */}
                                                        {message.text && message.text.trim() && (
                                                            <p className="text-sm whitespace-pre-wrap leading-relaxed" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                                                                {message.text}
                                                            </p>
                                                        )}
                                                        <div className="flex items-center justify-end gap-1 mt-0.5">
                                                            <p
                                                                className={`text-[11px] leading-none ${
                                                                    isOwnMessage
                                                                        ? 'text-primary-foreground/70'
                                                                        : 'text-[#667781]'
                                                                }`}
                                                            >
                                                                {format(
                                                                    message.timestamp,
                                                                    'HH:mm',
                                                                    { locale: ptBR }
                                                                )}
                                                            </p>
                                                            {isOwnMessage && (
                                                                <span className={`text-[11px] leading-none ${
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
                                <div className="px-4 py-2 border-t border-[#e4e6eb] bg-white">
                                    <div className="flex items-center gap-2">
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={handleFileClick}
                                            className="hover:bg-[#f0f2f5] text-[#54656f]"
                                        >
                                            <Paperclip className="h-6 w-6" />
                                        </Button>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            className="hidden"
                                            onChange={handleFileChange}
                                            accept="*/*"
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
                                                className="pr-10 bg-white border-[#e4e6eb] text-[#111b21] placeholder:text-[#667781] focus:border-[#e4e6eb] rounded-lg h-11"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="absolute right-1 top-1/2 transform -translate-y-1/2 hover:bg-[#f0f2f5] text-[#54656f]"
                                            >
                                                <Smile className="h-6 w-6" />
                                            </Button>
                                        </div>
                                        <Button
                                            onClick={() => handleSendMessage()}
                                            disabled={(!messageText.trim() && !uploadingFile) || uploadingFile}
                                            size="icon"
                                            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full h-11 w-11 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <Send className="h-5 w-5" />
                                        </Button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 flex items-center justify-center bg-[#efeae2]">
                                <div className="text-center text-[#667781] px-8">
                                    <div className="mb-6 flex justify-center">
                                        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center shadow-lg">
                                            <Phone className="h-12 w-12 text-primary/60" />
                                        </div>
                                    </div>
                                    <h3 className="text-2xl font-bold text-[#111b21] mb-3">
                                        Selecione uma conversa
                                    </h3>
                                    <p className="text-[#667781] max-w-md">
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
                    className="fixed inset-0 z-[9999] bg-black/95"
                    onClick={() => setSelectedImage(null)}
                    style={{ 
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        width: '100vw',
                        height: '100vh',
                        overflow: 'hidden',
                        zIndex: 9999,
                        margin: 0,
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    {/* Botão de Fechar */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedImage(null);
                        }}
                        className="fixed top-4 right-4 z-[10000] p-3 rounded-full bg-black/80 hover:bg-black text-white transition-colors shadow-lg"
                        aria-label="Fechar imagem"
                        style={{ zIndex: 10000 }}
                    >
                        <X className="h-6 w-6" />
                    </button>
                    
                    {/* Container da imagem para manter qualidade original */}
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '100%',
                            height: '100%',
                            minWidth: 'fit-content',
                            minHeight: 'fit-content'
                        }}
                    >
                        {/* Imagem Ampliada em Tela Cheia - Mantém qualidade e resolução original */}
                        <img
                            src={selectedImage}
                            alt="Imagem ampliada"
                            style={{ 
                                maxWidth: 'calc(100vw - 40px)',
                                maxHeight: 'calc(100vh - 40px)',
                                width: 'auto',
                                height: 'auto',
                                objectFit: 'contain',
                                display: 'block',
                                WebkitBackfaceVisibility: 'hidden',
                                WebkitTransform: 'translateZ(0)',
                                transform: 'translateZ(0)',
                                backfaceVisibility: 'hidden',
                                userSelect: 'none',
                                WebkitUserSelect: 'none',
                                pointerEvents: 'auto',
                                // Força renderização em alta qualidade
                                imageRendering: 'auto',
                            }}
                            onClick={(e) => e.stopPropagation()}
                            loading="eager"
                            draggable={false}
                            onLoad={(e) => {
                                // Garante que a imagem seja renderizada em sua resolução original
                                const img = e.target as HTMLImageElement;
                                img.style.imageRendering = 'auto';
                                // Se a imagem for menor que a tela, exibe em tamanho natural
                                if (img.naturalWidth && img.naturalHeight && typeof window !== 'undefined') {
                                    const maxWidth = window.innerWidth - 40;
                                    const maxHeight = window.innerHeight - 40;
                                    
                                    if (img.naturalWidth <= maxWidth && img.naturalHeight <= maxHeight) {
                                        img.style.width = `${img.naturalWidth}px`;
                                        img.style.height = `${img.naturalHeight}px`;
                                        img.style.maxWidth = `${img.naturalWidth}px`;
                                        img.style.maxHeight = `${img.naturalHeight}px`;
                                    }
                                }
                            }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ChatPage() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Não renderiza até estar montado no cliente
    if (!mounted) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    return <ChatContent />;
}
