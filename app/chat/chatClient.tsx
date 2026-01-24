'use client';

// Força renderização dinâmica para evitar erros durante o build

import { useSession } from 'next-auth/react';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Search, Send, Phone, Video, MoreVertical, Paperclip, Smile, X, Download, File, Sparkles, Zap, AlertCircle, Plus, MessageSquarePlus, User } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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

function getChatKey(conv: Conversation): string {
    // sempre prioriza o id serializado real do chat
    const raw = conv.participantId || conv.id || "";
    if (!raw) return "";
  
    // se já tem @c.us / @g.us / @lid, mantém
    if (raw.includes("@")) return raw;
  
    // fallback (contato comum)
    return `${raw}@c.us`;
  }
  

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

    // ======= NOVA CONVERSA =======
    const [showNewChatModal, setShowNewChatModal] = useState(false);
    const [newChatPhone, setNewChatPhone] = useState('');
    const [newChatName, setNewChatName] = useState('');
    const [newChatMessage, setNewChatMessage] = useState('');
    const [startingNewChat, setStartingNewChat] = useState(false);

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

            const conv = conversations.find((c) => getChatKey(c) === selectedConversation);
            if (!conv) return;

            const chatId = conv ? getChatKey(conv) : selectedConversation;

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

            const conv = conversations.find((c) => getChatKey(c) === selectedConversation);
            if (!conv) return;

            const chatId = conv ? getChatKey(conv) : selectedConversation;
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
    const processingAiMessagesRef = useRef<Set<string | number>>(new Set()); // ✅ Rastreia mensagens que já estão sendo processadas pela IA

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

            // ✅ Log quando useEffect é disparado
            console.log(`[Chat] 🔄 useEffect disparado para selectedConversation:`, selectedConversation);
            
            // ✅ Pequeno delay para garantir que o estado foi atualizado antes de carregar
            // Isso evita condições de corrida
            const timeoutId = setTimeout(() => {
                // Verifica novamente se ainda é o chat selecionado antes de carregar
                if (selectedConversation) {
                    console.log(`[Chat] ✅ useEffect: selectedConversation definido. Carregando mensagens para: ${selectedConversation}`);
                    loadMessages(selectedConversation).catch((error) => {
                        console.error('[Chat] ❌ Erro ao carregar mensagens no useEffect:', error);
                    });
                } else {
                    console.warn('[Chat] ⚠️ useEffect: selectedConversation é null, não carregando mensagens');
                }
            }, 50);

            // Armazena timeout para limpeza
            (messagesPollingIntervalRef as any).loadTimeout = timeoutId;

            // ✅ Polling ULTRA-RÁPIDO para atualização em tempo real (400ms)
            // Similar ao WhatsApp, verifica novas mensagens constantemente
            let lastPollTime = 0;
            const pollMessages = () => {
                const now = Date.now();
                // ✅ Evita polling muito frequente (mínimo 300ms entre requisições)
                if (now - lastPollTime < 300) {
                    return;
                }
                lastPollTime = now;
                
                if (selectedConversation) {
                    const currentChat = selectedConversation;
                    // ✅ Permite polling contínuo para atualização em tempo real
                    // Não bloqueia completamente - permite verificação constante
                    loadMessages(currentChat, true).catch((err) => {
                        // Log silencioso para não poluir o console
                        if (process.env.NODE_ENV === 'development') {
                            console.warn('Erro no polling de mensagens (continuando):', err);
                        }
                    });
                }
            };

            // ✅ Polling base: 800ms para verificação constante e em tempo real
            messagesPollingIntervalRef.current = setInterval(pollMessages, 800);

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
                
                // ✅ Log detalhado para debug
                if (process.env.NODE_ENV === 'development') {
                    console.log(`[Chat] Resposta completa:`, {
                        hasChats: !!data.chats,
                        chatsType: Array.isArray(data.chats) ? 'array' : typeof data.chats,
                        chatsLength: Array.isArray(data.chats) ? data.chats.length : 0,
                        status: data.status,
                        message: data.message,
                        connectionState: data.connectionState,
                    });
                }
                
                // ✅ Garante que chats é um array
                const chatsArray = Array.isArray(data.chats) ? data.chats : [];
                
                // ✅ Se o servidor pediu para tentar novamente, faz retry
                if (data.retry === true && chatsArray.length === 0) {
                    console.log(`[Chat] Servidor pediu retry. Tentando novamente em 2s...`);
                    setTimeout(() => {
                        loadConversations(true, 0); // Silencioso, reseta contador
                    }, 2000);
                    return;
                }
                
                // ✅ Se recebeu chats, processa normalmente
                if (chatsArray.length > 0) {
                    // ✅ Marca que tem chats e reseta contador de retry
                    hasChatsRef.current = true;
                    retryAttemptsRef.current = 0;
                    
                    if (!silent) {
                        console.log(`✅ [Chat] ${chatsArray.length} conversas recebidas e prontas para exibição`);
                    }
                } else {
                    // ✅ Verifica se é problema de conexão
                    if (data.connectionState && data.connectionState !== 'CONNECTED') {
                        console.warn(`[Chat] WhatsApp não está conectado: ${data.connectionState}. Mensagem: ${data.message || 'N/A'}`);
                        if (!silent) {
                            setLoading(false);
                        }
                        return;
                    }
                    
                    // ✅ Se não recebeu chats e ainda tem tentativas, tenta novamente
                    if (retryCount < MAX_RETRIES) {
                        console.warn(`[Chat] Nenhum chat recebido (tentativa ${retryCount + 1}/${MAX_RETRIES}). Mensagem: ${data.message || 'N/A'}. Tentando novamente em ${RETRY_DELAY}ms...`);
                        retryAttemptsRef.current = retryCount + 1;
                        
                        // ✅ Retry rápido
                        setTimeout(() => {
                            loadConversations(silent, retryCount + 1);
                        }, RETRY_DELAY);
                        return;
                    } else {
                        // ✅ Reset contador após todas as tentativas
                        retryAttemptsRef.current = 0;
                        console.warn(`[Chat] Nenhum chat recebido após ${retryCount + 1} tentativas. Mensagem: ${data.message || 'N/A'}`);
                    }
                }
                
                if (!silent || chatsArray.length > 0) {
                    console.log(`[Chat] Dados recebidos:`, {
                        chatsCount: chatsArray.length,
                        message: data.message,
                        tentativa: retryCount + 1,
                    });
                }
                
                // ✅ Processa e normaliza as conversas
                const newChats = chatsArray
                    .filter((chat: any) => {
                        // ✅ Filtra apenas chats inválidos
                        if (!chat || !chat.id) {
                            if (process.env.NODE_ENV === 'development') {
                                console.warn(`[Chat] Chat inválido ignorado:`, chat);
                            }
                            return false;
                        }
                        return true;
                    })
                    .map((chat: any) => {
                        // ✅ Normaliza lastMessageTime para sempre ser Date ou undefined
                        if (chat.lastMessageTime) {
                            if (typeof chat.lastMessageTime === 'string') {
                                chat.lastMessageTime = new Date(chat.lastMessageTime);
                            } else if (typeof chat.lastMessageTime === 'number') {
                                // Se for timestamp em segundos, converte para ms
                                chat.lastMessageTime = new Date(
                                    chat.lastMessageTime > 1000000000000 
                                        ? chat.lastMessageTime 
                                        : chat.lastMessageTime * 1000
                                );
                            }
                            // Se já for Date, mantém como está
                        }
                        
                        // ✅ Garante que participantId existe (usa id como fallback)
                        if (!chat.participantId && chat.id) {
                            chat.participantId = typeof chat.id === 'string' ? chat.id : (chat.id._serialized || chat.id.id || String(chat.id));
                        }
                        
                        // ✅ Garante que participantName existe
                        if (!chat.participantName) {
                            chat.participantName = chat.name || 'Desconhecido';
                        }
                        
                        return chat as Conversation;
                    });
                
                if (!silent && newChats.length > 0) {
                    console.log(`✅ [Chat] ${newChats.length} chats processados e prontos para exibição`);
                    hasChatsRef.current = true; // ✅ Marca que tem chats
                }
                
                if (newChats.length === 0 && chatsArray.length > 0) {
                    console.warn(`⚠️ [Chat] Todos os ${chatsArray.length} chats foram filtrados como inválidos`);
                }
                
                // ✅ Preserva a conversa selecionada e atualiza inteligentemente
                setConversations((prevConversations) => {
                    // Se é a primeira carga, retorna diretamente
                    if (prevConversations.length === 0) {
                        if (newChats.length > 0) {
                            hasChatsRef.current = true; // ✅ Marca que tem chats
                            if (process.env.NODE_ENV === 'development') {
                                console.log(`✅ [Chat] Primeira carga: ${newChats.length} conversas adicionadas ao estado`);
                            }
                        }
                        return newChats;
                    }
                    
                    if (process.env.NODE_ENV === 'development' && newChats.length > 0) {
                        console.log(`[Chat] Atualizando conversas: ${prevConversations.length} → ${newChats.length}`);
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
    
    // ✅ Log para debug (apenas em desenvolvimento)
    if (process.env.NODE_ENV === 'development') {
        if (conversations.length > 0 && filteredConversations.length === 0 && searchQuery.trim() === '') {
            console.warn(`⚠️ [Chat] ${conversations.length} conversas no estado, mas todas foram filtradas. Verificando...`);
            conversations.forEach((conv, idx) => {
                console.log(`  Conversa ${idx + 1}:`, {
                    id: conv.id,
                    participantName: conv.participantName,
                    archived: conv.archived,
                    hasId: !!conv.id,
                    hasParticipantId: !!conv.participantId,
                });
            });
        }
    }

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
        // ✅ Verifica se o chat ainda está selecionado
        if (selectedConversation !== conversationId && !isPolling) {
            return;
        }
        
        // ✅ Bloqueia primeira carga se já estiver carregando
        // ✅ Em polling, permite múltiplas requisições para atualização em tempo real
        if (!isPolling && isLoadingMessagesRef.current) return;
        
        // ✅ Em polling, não bloqueia completamente - permite verificação contínua
        if (isPolling && isLoadingMessagesRef.current) {
            // Aguarda um pouco e tenta novamente
            return;
        }
        
        isLoadingMessagesRef.current = true;

        try {

            
            // Busca a conversa
            // ✅ Agora conversationId JÁ é o chatId real (@c.us/@g.us/@lid)
            // então não precisa mais procurar a conversa por c.id
            const normalizedChatId = conversationId;

            if (!normalizedChatId || typeof normalizedChatId !== "string") {
            if (!isPolling) {
                setMessages([]);
            }
            return;
            }

            // ✅ Reseta cursor na primeira carga
            if (!isPolling) {
            lastCursorByChatRef.current[normalizedChatId] = 0;
            }

            
            const cursor = lastCursorByChatRef.current[normalizedChatId] || 0;
            const afterParam = isPolling && cursor > 0 ? `&after=${cursor}` : "";
            // ✅ Aumenta amount para garantir que pega todas as mensagens, incluindo a última
            // Na primeira carga busca mais mensagens, no polling busca apenas as novas
            const amount = isPolling ? 50 : 100;

            const url =
                `/api/whatsapp/messages?chatId=${encodeURIComponent(normalizedChatId)}` +
                `&amount=${amount}${afterParam}`;

            
            console.log(`[Chat] 🔄 Buscando mensagens: ${normalizedChatId} (polling: ${isPolling})`);
            
            const res = await fetch(url);
            
            if (!res.ok) {
                console.warn(`[Chat] ⚠️ Erro ${res.status} ao buscar mensagens`);
                if (!isPolling) {
                    setMessages([]);
                }
                return;
            }
            
            const data = await res.json();
            
            // Verifica se o chat ainda está selecionado
            if (selectedConversation !== conversationId && !isPolling) {
                return;
            }
            
            // Valida resposta
            if (!data.messages || !Array.isArray(data.messages)) {
                console.warn(`[Chat] ⚠️ Resposta inválida:`, data);
                if (!isPolling) {
                    setMessages([]);
                }
                return;
            }
            
            console.log(`[Chat] ✅ Recebidas ${data.messages.length} mensagens do WPPConnect`);
            
            // ✅ Atualiza cursor SEMPRE que receber uma resposta válida, com clamp para não avançar para o futuro
            // Isso garante que o cursor está sempre atualizado, mesmo se não houver mensagens novas
            if (typeof data.cursor === "number" && data.cursor > 0) {
                // ✅ Clamp para não avançar para o futuro (máximo 2s à frente)
                const clampedCursor = Math.min(data.cursor, Date.now() + 2000);
                lastCursorByChatRef.current[normalizedChatId] = clampedCursor;
                console.log(`[Chat] 📍 Cursor atualizado para ${clampedCursor} (original: ${data.cursor}, chat: ${normalizedChatId})`);
            }
              
            
            // Em polling, retorna se não há mensagens novas
            if (isPolling && data.messages.length === 0) {
                return;
            }
            
            // ✅ Formata mensagens do WPPConnect para o formato da UI
            // WPPConnect _serializeMessageObj retorna: id, from, to, chatId, fromMe, sender, timestamp, content, type, isMedia, isMMS, mediaData
            const formattedMessages: Message[] = data.messages.map((msg: any) => {
                    // ✅ WPPConnect _serializeMessageObj usa 'content' (não 'body')
                    const body = msg.content || msg.body || '';
                    const msgType = msg.type || '';
                    const mimeType = msg.mimetype || msg.mediaData?.mimetype || '';
                    
                    // ✅ WPPConnect retorna isMedia/isMMS diretamente
                    const hasMedia = msg.isMedia || msg.isMMS || (msgType !== 'chat' && msgType !== 'text');
                    const isImage = hasMedia && (msgType === 'image' || msgType === 'sticker' || mimeType.startsWith('image/'));
                    const isFile = hasMedia && (msgType === 'document' || msgType === 'video' || msgType === 'audio' || msgType === 'ptt' || mimeType.startsWith('application/') || mimeType.startsWith('video/') || mimeType.startsWith('audio/'));
                    
                    // Extrai dados básicos
                    // ✅ O WPPConnect pode retornar ID como objeto { fromMe, remote, id, _serialized } ou string
                    // Usa _serialized se disponível, senão tenta extrair o id interno
                    let messageIdStr: string;
                    if (typeof msg.id === 'string') {
                        messageIdStr = msg.id;
                    } else if (msg.id && typeof msg.id === 'object') {
                        // Prioriza _serialized, depois id interno, depois converte objeto
                        messageIdStr = msg.id._serialized || msg.id.id || JSON.stringify(msg.id);
                    } else {
                        // Fallback: usa timestamp + fromMe + texto para criar ID único
                        const fallbackId = `${msg.timestamp || msg.t || Date.now()}_${msg.fromMe ? '1' : '0'}_${(msg.body || msg.text || '').substring(0, 20)}`;
                        messageIdStr = fallbackId;
                    }
                    const msgTimestamp = msg.timestamp || msg.t || 0;
                    const timestamp = typeof msgTimestamp === 'number' ? new Date(msgTimestamp * 1000) : new Date();
                    
                    // Extrai senderId
                    let senderId = 0;
                    if (msg.fromMe) {
                        senderId = parseInt(session?.user?.id || '0');
                    } else {
                        const fromStr = typeof msg.from === 'string' ? msg.from : String(msg.from || '');
                        const numberOnly = fromStr.replace(/@[cg]\.us$/, '').replace(/@lid$/, '');
                        senderId = parseInt(numberOnly) || 0;
                    }
                    
                    // Extrai senderName
                    const senderName = msg.sender?.pushname || msg.sender?.name || msg.sender?.shortName || 'Desconhecido';
                    
                    // Processa mídia
                    let imageUrl: string | undefined = undefined;
                    let fileUrl: string | undefined = undefined;
                    let text = body || msg.caption || '';
                    
                    if (isImage) {
                        const mediaUrl = msg.mediaData?.url || msg.mediaUrl || body;
                        if (mediaUrl && mediaUrl !== body) {
                            imageUrl = mediaUrl.startsWith('data:') ? mediaUrl : convertBase64ToDataUrl(mediaUrl, mimeType || 'image/jpeg');
                        } else if (isBase64Image(body)) {
                            imageUrl = convertBase64ToDataUrl(body, mimeType || 'image/jpeg');
                        }
                        text = msg.caption || '';
                    } else if (isFile) {
                        const mediaUrl = msg.mediaData?.url || msg.mediaUrl || body;
                        if (mediaUrl && mediaUrl !== body) {
                            if (mediaUrl.startsWith('data:')) {
                                fileUrl = mediaUrl;
                            } else if (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://')) {
                                fileUrl = mediaUrl;
                            } else if (mediaUrl.length > 100) {
                                fileUrl = convertBase64ToDataUrl(mediaUrl, mimeType || 'application/octet-stream');
                            }
                        }
                        text = msg.caption || '';
                    }
                    
                    return {
                        id: messageIdStr,
                        text: text,
                        senderId: senderId,
                        senderName: senderName,
                        senderRole: msg.fromMe ? session?.user?.role || '' : 'CLIENTE',
                        timestamp: timestamp,
                        isRead: msg.ack === 3 || msg.ack === 2,
                        imageUrl: imageUrl,
                        fileUrl: fileUrl,
                        fileType: isImage ? 'image' : (isFile ? 'file' : undefined),
                        filename: msg.filename || (isImage ? 'Imagem' : (isFile ? 'Arquivo' : undefined)),
                        messageId: (hasMedia && (isFile || isImage)) ? messageIdStr : undefined,
                        mimeType: (hasMedia && mimeType) ? mimeType : undefined,
                    };
                });
                
                console.log(`[Chat] ✅ ${formattedMessages.length} mensagens formatadas`);
                
                // Se estiver em modo polling, só atualiza se houver novas mensagens
                if (isPolling) {
                    // ✅ Verifica se o chat ainda está selecionado antes de atualizar
                    if (selectedConversation !== conversationId) {
                        if (process.env.NODE_ENV === 'development') {
                            console.log(`⚠️ Chat mudou durante polling. Ignorando atualização para ${conversationId}`);
                        }
                        return;
                    }
                    
                    // Verifica se há mensagens novas
                    if (formattedMessages.length === 0) {
                        // ✅ Atualiza cursor mesmo se não houver mensagens novas, com clamp para não avançar para o futuro
                        // Isso garante sincronização contínua
                        if (typeof data.cursor === "number" && data.cursor > 0) {
                            const clampedCursor = Math.min(data.cursor, Date.now() + 2000);
                            lastCursorByChatRef.current[normalizedChatId] = clampedCursor;
                        }
                        return;
                    }
                    
                    // Merge com mensagens existentes - ATUALIZAÇÃO EM TEMPO REAL
                    setMessages((prev) => {
                        if (selectedConversation !== conversationId) {
                            return prev;
                        }
                        
                        const prevIds = new Set(prev.map((m) => m.id));
                        
                        // ✅ Deduplicação simples: apenas por ID
                        // NÃO remove mensagens baseado em conteúdo (pode haver mensagens legítimas com mesmo texto)
                        const onlyNew = formattedMessages.filter((m) => {
                            // Verifica apenas por ID (mais seguro e preciso)
                            return !prevIds.has(m.id);
                        });
                        
                        // ✅ Remove APENAS mensagens otimistas que foram substituídas por mensagens reais
                        // NÃO remove mensagens reais do servidor - isso causa flickering
                        const messagesToKeep = prev.filter((p) => {
                            // Só processa mensagens otimistas (ID é apenas números/timestamp)
                            const isOptimistic = /^\d+$/.test(String(p.id));
                            if (!isOptimistic) {
                                // ✅ Mensagem real do servidor - SEMPRE mantém
                                // Não remove baseado em conteúdo para evitar flickering
                                return true;
                            }
                            
                            // Para mensagens otimistas, verifica se há versão real nas novas mensagens
                            const hasRealVersion = formattedMessages.some((m) => {
                                // A nova mensagem deve ser real (não otimista)
                                const isRealMessage = !/^\d+$/.test(String(m.id));
                                if (!isRealMessage) return false;
                                
                                // Comparação flexível mas precisa:
                                // - Mesmo texto (com trim para ignorar espaços extras)
                                const pText = (p.text || '').trim();
                                const mText = (m.text || '').trim();
                                const sameText = pText === mText || (pText === '' && mText === '');
                                
                                // - Mesmo sender
                                const sameSender = p.senderId === m.senderId;
                                
                                // - Tempo próximo (10 segundos para dar margem de rede e dessincronização)
                                const timeDiff = Math.abs(p.timestamp.getTime() - m.timestamp.getTime());
                                const sameTime = timeDiff < 10000;
                                
                                // Para mensagens com mídia, também verifica se tem a mesma mídia
                                const sameMedia = (p.imageUrl && m.imageUrl && p.imageUrl === m.imageUrl) ||
                                                 (p.fileUrl && m.fileUrl && p.fileUrl === m.fileUrl) ||
                                                 (!p.imageUrl && !p.fileUrl && !m.imageUrl && !m.fileUrl);
                                
                                // Só remove se for a mesma mensagem (texto + sender + tempo + mídia)
                                return sameText && sameSender && sameTime && sameMedia;
                            });
                            
                            // Se encontrou versão real, remove a otimista
                            if (hasRealVersion) {
                                console.log(`[Chat] 🗑️ Removendo mensagem otimista (ID: ${p.id}) - versão real encontrada`);
                                return false;
                            }
                            
                            // Mantém a otimista se não encontrou versão real ainda
                            return true;
                        });
                        
                        if (onlyNew.length === 0) {
                            // Mesmo sem mensagens novas, pode precisar remover otimistas
                            if (messagesToKeep.length !== prev.length) {
                                return messagesToKeep;
                            }
                            if (typeof data.cursor === "number" && data.cursor > 0) {
                                const clampedCursor = Math.min(data.cursor, Date.now() + 2000);
                                lastCursorByChatRef.current[normalizedChatId] = clampedCursor;
                            }
                            return prev;
                        }
                        
                        console.log(`[Chat] 🔔 ${onlyNew.length} nova(s) mensagem(ns) recebida(s) em tempo real!`);
                        
                        // ✅ Debug: Log detalhado das mensagens recebidas
                        console.log(`[Chat] 🔍 Debug - Mensagens novas:`, onlyNew.map(m => ({
                            id: m.id,
                            text: m.text?.substring(0, 30),
                            senderRole: m.senderRole,
                            hasText: !!m.text,
                            textLength: m.text?.length || 0
                        })));
                        console.log(`[Chat] 🔍 Debug - Contexto:`, {
                            selectedConversation,
                            normalizedChatId,
                            conversationId,
                            aiModeByChatKeys: Object.keys(aiModeByChat),
                            aiModeForSelected: aiModeByChat[selectedConversation],
                            aiModeForNormalized: aiModeByChat[normalizedChatId],
                            aiModeForConversationId: aiModeByChat[conversationId]
                        });
                        console.log(`[Chat] 🔍 Debug - aiModeByChat completo:`, aiModeByChat);
                        
                        // ✅ Detecta mensagens recebidas (não enviadas pelo usuário) e dispara IA se habilitada
                        const receivedMessages = onlyNew.filter((m) => m.senderRole === 'CLIENTE' && m.text && m.text.trim());
                        console.log(`[Chat] 🔍 Debug - Mensagens recebidas filtradas:`, receivedMessages.length, receivedMessages.map(m => ({ id: m.id, text: m.text?.substring(0, 30) })));
                        
                        // ✅ Debug: Verifica condições para disparar IA
                        const hasReceivedMessages = receivedMessages.length > 0;
                        const isAiEnabled = aiModeByChat[selectedConversation];
                        console.log(`[Chat] 🔍 Debug - Condições para IA:`, {
                            hasReceivedMessages,
                            isAiEnabled,
                            selectedConversation,
                            willTriggerAI: hasReceivedMessages && isAiEnabled
                        });
                        
                        // ✅ Sempre tenta processar se houver mensagens recebidas
                        // O backend vai verificar se a IA está habilitada
                        if (hasReceivedMessages) {
                            console.log(`[Chat] 🤖 Tentando processar ${receivedMessages.length} mensagem(ns) recebida(s)... (IA local: ${isAiEnabled ? 'habilitada' : 'desabilitada'})`);
                            // ✅ Dispara processamento da IA em background (não bloqueia UI)
                            // O backend vai verificar se a IA está realmente habilitada
                            receivedMessages.forEach((msg) => {
                                // ✅ Evita processar a mesma mensagem múltiplas vezes
                                if (processingAiMessagesRef.current.has(msg.id)) {
                                    console.log(`[Chat] ⏭️ Mensagem ${msg.id} já está sendo processada pela IA, pulando...`);
                                    return;
                                }
                                
                                // Marca como sendo processada
                                processingAiMessagesRef.current.add(msg.id);
                                
                                console.log(`[Chat] 📤 Disparando IA para mensagem ${msg.id}: "${msg.text?.substring(0, 50)}..."`);
                                // Pequeno delay para garantir que a mensagem foi salva no backend
                                setTimeout(() => {
                                    // Chama endpoint específico para processar IA
                                    fetch('/api/whatsapp/process-ai', {
                                        method: 'POST',
                                        headers: {
                                            'Content-Type': 'application/json',
                                        },
                                        body: JSON.stringify({
                                            chatId: normalizedChatId || conversationId || selectedConversation,
                                            messageId: String(msg.id),
                                            messageText: msg.text.trim(),
                                        }),
                                    }).then((res) => {
                                        if (res.ok) {
                                            const responseData = res.json();
                                            responseData.then(data => {
                                                if (data.processed) {
                                                    console.log(`[Chat] ✅ IA processou mensagem ${msg.id} com sucesso`);
                                                } else if (data.skipped) {
                                                    console.log(`[Chat] ⏭️ IA pulou mensagem ${msg.id}: ${data.skipped}`);
                                                }
                                                // ✅ Remove do set após processamento (sucesso ou skip)
                                                processingAiMessagesRef.current.delete(msg.id);
                                            }).catch(() => {
                                                // Remove em caso de erro no parse
                                                processingAiMessagesRef.current.delete(msg.id);
                                            });
                                        } else {
                                            console.warn(`[Chat] ⚠️ IA não processou mensagem ${msg.id}:`, res.status);
                                            res.json().then(data => {
                                                console.warn(`[Chat] ⚠️ Detalhes do erro:`, data);
                                                // Remove após erro
                                                processingAiMessagesRef.current.delete(msg.id);
                                            }).catch(() => {
                                                processingAiMessagesRef.current.delete(msg.id);
                                            });
                                        }
                                    }).catch((err) => {
                                        console.error('[Chat] ❌ Erro ao disparar IA:', err);
                                        // Remove em caso de erro de rede
                                        processingAiMessagesRef.current.delete(msg.id);
                                    });
                                }, 500);
                            });
                        } else {
                            if (isAiEnabled) {
                                console.log(`[Chat] ⚠️ IA habilitada mas nenhuma mensagem recebida detectada`);
                            }
                        }
                        
                        // ✅ Merge: mantém mensagens existentes (removendo otimistas substituídas) + novas mensagens
                        const merged = [...messagesToKeep, ...onlyNew].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
                        
                        // ✅ Deduplicação final: por ID e por conteúdo (para capturar duplicatas de mudança de status)
                        const seenIds = new Set<string | number>();
                        // ✅ Chave mais robusta: texto + senderId (sem timestamp, pois a mensagem pode ter timestamps diferentes)
                        const seenContent = new Map<string, { timestamp: number; id: string | number }>(); // key: text+senderId, value: { timestamp, id }
                        
                        const uniqueMessages = merged.filter((msg) => {
                            // 1) Verifica por ID primeiro (mais rápido e preciso)
                            if (seenIds.has(msg.id)) {
                                console.log(`[Chat] 🗑️ Removendo duplicata por ID: ${msg.id} (texto: "${(msg.text || '').substring(0, 30)}...")`);
                                return false;
                            }
                            seenIds.add(msg.id);
                            
                            // 2) Verifica por conteúdo (mesmo texto + senderId + timestamp próximo)
                            // Isso captura duplicatas que surgem quando o status da mensagem muda (ex: 1 tick -> 2 ticks)
                            // ✅ Aumentado para 10 segundos para cobrir delays de rede e dessincronização de relógio
                            const msgTime = msg.timestamp.getTime();
                            const contentKey = `${(msg.text || '').trim()}|${msg.senderId}`;
                            const existing = seenContent.get(contentKey);
                            
                            if (existing !== undefined) {
                                const timeDiff = Math.abs(existing.timestamp - msgTime);
                                // Se é a mesma mensagem (mesmo conteúdo, mesmo sender, tempo próximo - 10 segundos)
                                if (timeDiff < 10000) {
                                    console.log(`[Chat] 🗑️ Removendo duplicata por conteúdo: "${(msg.text || '').substring(0, 30)}..." (ID: ${msg.id}, existingID: ${existing.id}, timeDiff: ${timeDiff}ms)`);
                                    return false;
                                }
                            }
                            
                            // Registra a mensagem para detectar futuras duplicatas
                            seenContent.set(contentKey, { timestamp: msgTime, id: msg.id });
                            
                            return true;
                        });
                        
                        // ✅ Atualiza cursor SEMPRE, mesmo se não houver mensagens novas, com clamp para não avançar para o futuro
                        // Isso garante que o cursor está sempre sincronizado
                        if (typeof data.cursor === "number" && data.cursor > 0) {
                            const clampedCursor = Math.min(data.cursor, Date.now() + 2000);
                            lastCursorByChatRef.current[normalizedChatId] = clampedCursor;
                        }
                        
                        // ✅ Scroll automático quando novas mensagens chegarem (se usuário estiver no final)
                        if (onlyNew.length > 0) {
                            // Pequeno delay para garantir que o DOM foi atualizado
                            setTimeout(() => {
                                if (isUserAtBottomRef.current) {
                                    scrollToBottom();
                                }
                            }, 100);
                        }
                        
                        return uniqueMessages;
                    });
                    
                    return;
                } else {
                    // Primeira carga - sempre atualiza
                    if (selectedConversation !== conversationId) {
                        setMessages([]);
                        return;
                    }
                    
                    // ✅ Deduplicação na primeira carga: por ID e por conteúdo (para capturar duplicatas de mudança de status)
                    const seenIds = new Set<string | number>();
                    const seenContent = new Map<string, { timestamp: number; id: string | number }>();
                    
                    const deduplicatedMessages = formattedMessages.filter((msg) => {
                        // 1) Verifica por ID primeiro
                        if (seenIds.has(msg.id)) {
                            return false;
                        }
                        seenIds.add(msg.id);
                        
                        // 2) Verifica por conteúdo (mesmo texto + senderId + timestamp próximo)
                        // ✅ Aumentado para 10 segundos para cobrir delays de rede e dessincronização de relógio
                        const msgTime = msg.timestamp.getTime();
                        const contentKey = `${(msg.text || '').trim()}|${msg.senderId}`;
                        const existing = seenContent.get(contentKey);
                        
                        if (existing !== undefined) {
                            const timeDiff = Math.abs(existing.timestamp - msgTime);
                            // Se é a mesma mensagem (mesmo conteúdo, mesmo sender, tempo próximo - 10 segundos)
                            if (timeDiff < 10000) {
                                return false;
                            }
                        }
                        
                        seenContent.set(contentKey, { timestamp: msgTime, id: msg.id });
                        return true;
                    });
                    
                    const sortedMessages = [...deduplicatedMessages].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
                    
                    console.log(`[Chat] ✅ Atualizando com ${sortedMessages.length} mensagens (${formattedMessages.length} antes da deduplicação)`);
                    
                    setMessages(sortedMessages);
                    lastMessageCountRef.current = sortedMessages.length;
                    if (sortedMessages.length > 0) {
                        lastMessageTimestampRef.current = sortedMessages[sortedMessages.length - 1].timestamp;
                    }
                    
                    setTimeout(() => scrollToBottom(), 100);
                }
        } catch (error: any) {
            // ✅ Tratamento de erro melhorado - não quebra o polling
            const errorMessage = error?.message || String(error);
            
            // ✅ Trata timeout/erro de gateway como erro recuperável
            if (
                errorMessage.includes('Timeout') || 
                errorMessage.includes('timeout') ||
                errorMessage.includes('504') ||
                errorMessage.includes('Gateway Time-out') ||
                errorMessage.includes('Gateway Timeout') ||
                errorMessage.includes('502') ||
                errorMessage.includes('503')
            ) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`⚠️ Timeout/erro de gateway ao carregar mensagens para ${conversationId}. Continuando polling...`);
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
            isLoadingMessagesRef.current = false;
        }
    };

    // ======= INICIAR NOVA CONVERSA =======
    const handleStartNewChat = async () => {
        // Validação básica
        if (!newChatPhone.trim()) {
            toast.error('Por favor, informe o número de telefone');
            return;
        }
        if (!newChatMessage.trim()) {
            toast.error('Por favor, escreva uma mensagem inicial');
            return;
        }

        try {
            setStartingNewChat(true);

            // Formata o número de telefone (remove caracteres não numéricos)
            let phoneNumber = newChatPhone.replace(/\D/g, '');
            
            // Adiciona código do país se não tiver (assume Brasil)
            if (!phoneNumber.startsWith('55') && phoneNumber.length <= 11) {
                phoneNumber = '55' + phoneNumber;
            }
            
            // ✅ Envia APENAS o número (sem @c.us) para que o backend faça checkNumberStatus
            // O backend vai verificar se o número existe e obter o ID correto
            const chatId = phoneNumber;

            // ✅ Adiciona timeout no fetch para evitar 504 do gateway
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 45000); // 45s timeout

            let messageSent = false;
            
            try {
                console.log('[NewChat] Enviando mensagem para:', chatId);
                
                // Envia a primeira mensagem
                const res = await fetch('/api/whatsapp/messages', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    signal: controller.signal,
                    body: JSON.stringify({
                        chatId: chatId,
                        message: newChatMessage.trim(),
                    }),
                });
                
                clearTimeout(timeoutId);
                
                console.log('[NewChat] Resposta status:', res.status);

                // ✅ Trata 504 como sucesso parcial (mensagem pode ter sido enviada)
                if (res.status === 504 || res.status === 502 || res.status === 503) {
                    console.warn('[NewChat] Gateway timeout, mas a mensagem pode ter sido enviada');
                    messageSent = true; // Assume sucesso
                } else {
                    const responseData = await res.json().catch(() => ({}));
                    console.log('[NewChat] Resposta dados:', responseData);
                    
                    // ✅ Verifica se teve sucesso (mesmo com status 200)
                    if (responseData.success || res.ok) {
                        messageSent = true;
                    } else {
                        // ✅ Captura erro corretamente (pode ser .error ou .message)
                        const errorMsg = responseData.error || responseData.message || 'Erro ao enviar mensagem';
                        throw new Error(errorMsg);
                    }
                }
            } catch (fetchError: any) {
                clearTimeout(timeoutId);
                console.error('[NewChat] Erro no fetch:', fetchError);
                
                // ✅ Se for abort (timeout), considera como sucesso parcial
                if (fetchError.name === 'AbortError') {
                    console.warn('[NewChat] Timeout no fetch, mas a mensagem pode ter sido enviada');
                    messageSent = true;
                } else {
                    throw fetchError;
                }
            }

            if (messageSent) {
                toast.success(`Mensagem enviada para ${newChatName || phoneNumber}!`);

                // ✅ Usa formato @c.us para identificar a conversa na lista
                const conversationId = `${phoneNumber}@c.us`;

                // Adiciona a nova conversa à lista local (para aparecer imediatamente)
                const newConversation: Conversation = {
                    id: conversationId,
                    participantId: conversationId,
                    participantName: newChatName.trim() || phoneNumber,
                    participantRole: 'CLIENTE',
                    lastMessage: newChatMessage.trim(),
                    lastMessageType: 'text',
                    lastMessageTime: new Date(),
                    unreadCount: 0,
                };

                // Adiciona no início da lista se não existir
                setConversations(prev => {
                    const exists = prev.some(c => c.id === conversationId || c.participantId === conversationId || c.id.includes(phoneNumber) || c.participantId.includes(phoneNumber));
                    if (exists) {
                        // Atualiza a conversa existente
                        return prev.map(c => 
                            (c.id === conversationId || c.participantId === conversationId || c.id.includes(phoneNumber) || c.participantId.includes(phoneNumber)) 
                                ? { ...c, lastMessage: newChatMessage.trim(), lastMessageTime: new Date() }
                                : c
                        );
                    }
                    return [newConversation, ...prev];
                });

                // Seleciona a nova conversa
                setSelectedConversation(conversationId);

                // Limpa os campos e fecha o modal
                setNewChatPhone('');
                setNewChatName('');
                setNewChatMessage('');
                setShowNewChatModal(false);

                // Recarrega as conversas para sincronizar
                setTimeout(() => {
                    loadConversations(true);
                }, 2000);
            }

        } catch (error: any) {
            console.error('Erro ao iniciar nova conversa:', error);
            toast.error(error.message || 'Erro ao iniciar conversa. Tente novamente.');
        } finally {
            setStartingNewChat(false);
        }
    };

    // Função para formatar número de telefone enquanto digita
    const formatPhoneInput = (value: string) => {
        // Remove tudo que não é número
        const numbers = value.replace(/\D/g, '');
        
        // Limita a 13 caracteres (55 + DDD + 9 dígitos)
        const limited = numbers.slice(0, 13);
        
        // Formata: (XX) XXXXX-XXXX ou similar
        if (limited.length <= 2) {
            return limited;
        } else if (limited.length <= 4) {
            return `(${limited.slice(0, 2)}) ${limited.slice(2)}`;
        } else if (limited.length <= 9) {
            return `(${limited.slice(0, 2)}) ${limited.slice(2, 7)}-${limited.slice(7)}`;
        } else {
            // Com código do país
            if (limited.startsWith('55')) {
                const ddd = limited.slice(2, 4);
                const firstPart = limited.slice(4, 9);
                const secondPart = limited.slice(9);
                return `+55 (${ddd}) ${firstPart}${secondPart ? '-' + secondPart : ''}`;
            }
            return `(${limited.slice(0, 2)}) ${limited.slice(2, 7)}-${limited.slice(7)}`;
        }
    };

    const handleSendMessage = async (fileUrl?: string, fileType?: 'image' | 'file', filename?: string) => {
        if ((!messageText.trim() && !fileUrl) || !selectedConversation) return;

        try {
            setUploadingFile(true);
            const conv = conversations.find((c) => getChatKey(c) === selectedConversation);
            if (!conv) return;

            // ✅ Usa getChatKey para garantir formato consistente (@c.us, @g.us, @lid, etc.)
            const normalizedChatId = getChatKey(conv);

            // Envia a mensagem via API
            const res = await fetch('/api/whatsapp/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    chatId: normalizedChatId, // Envia o ID completo do chat normalizado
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

            // ✅ Adiciona mensagem localmente e recarrega imediatamente
            setMessages((prev) => {
                // ✅ Evita duplicatas: verifica por ID e por conteúdo similar
                const exists = prev.some(m => {
                    // Mesmo ID
                    if (m.id === newMessage.id) return true;
                    
                    // Verifica se é mensagem otimista similar (mesmo usuário, mesmo conteúdo, tempo muito próximo)
                    const isOptimistic = /^\d+$/.test(String(m.id));
                    const isMyMessage = m.senderId === parseInt(session?.user?.id || '0');
                    
                    if (!isOptimistic || !isMyMessage) return false;
                    
                    // Comparação flexível de texto
                    const mText = (m.text || '').trim();
                    const newText = (newMessage.text || '').trim();
                    const sameText = mText === newText || (mText === '' && newText === '');
                    
                    // Mesmo sender
                    const sameSender = m.senderId === newMessage.senderId;
                    
                    // Tempo muito próximo (dentro de 1 segundo - mensagens otimistas são criadas quase simultaneamente)
                    const timeDiff = Math.abs(m.timestamp.getTime() - newMessage.timestamp.getTime());
                    const sameTime = timeDiff < 1000;
                    
                    // Para mensagens com mídia, também verifica se tem a mesma mídia
                    const sameMedia = (m.imageUrl && newMessage.imageUrl && m.imageUrl === newMessage.imageUrl) ||
                                     (m.fileUrl && newMessage.fileUrl && m.fileUrl === newMessage.fileUrl) ||
                                     (!m.imageUrl && !m.fileUrl && !newMessage.imageUrl && !newMessage.fileUrl);
                    
                    return sameText && sameSender && sameTime && sameMedia;
                });
                
                if (exists) {
                    console.log(`[Chat] ⚠️ Mensagem otimista já existe, pulando adição`);
                    return prev;
                }
                
                console.log(`[Chat] ✅ Adicionando mensagem otimista: "${newMessage.text?.substring(0, 50)}..."`);
                return [...prev, newMessage].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
            });
            setMessageText('');

            // ✅ Scroll para o final imediatamente
            setTimeout(() => {
                scrollToBottom();
            }, 50);

            // ✅ Atualiza lista de conversas
            setTimeout(() => {
                loadConversations(true);
            }, 500);
            
            // ✅ Polling único após enviar mensagem - usa polling (isPolling=true) para fazer MERGE
            // NÃO usa isPolling=false para evitar substituir todas as mensagens e perder a otimista
            setTimeout(() => {
                if (selectedConversation) {
                    // ✅ Usa polling para fazer merge, não substituição completa
                    loadMessages(selectedConversation, true).catch(() => {});
                }
            }, 1500);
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
                               <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowNewChatModal(true)}
                                    className="flex items-center gap-1 text-primary hover:text-primary hover:bg-primary/10"
                                >
                                    <Plus className="h-4 w-4" />
                                    Nova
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
                                    const isSelected = selectedConversation === getChatKey(conv);

                                    return (
                                        <div
                                            key={conv.id}
                                            onClick={() => {
                                                const chatKey = getChatKey(conv);

                                                console.log(`[Chat] 🖱️ Clique na conversa:`, {
                                                conversationId: conv.id,
                                                participantName: conv.participantName,
                                                participantId: conv.participantId,
                                                chatKey,
                                                currentSelected: selectedConversation,
                                                });

                                                // ✅ Se mudou de conversa (agora com chatKey), limpa e reseta cursor
                                                if (selectedConversation !== chatKey) {
                                                console.log(`[Chat] 🔄 Mudando de conversa: ${selectedConversation} → ${chatKey}`);
                                                setMessages([]);
                                                isLoadingMessagesRef.current = false;

                                                // ✅ Reseta cursor do chat real
                                                lastCursorByChatRef.current[chatKey] = 0;

                                                console.log(
                                                    `[Chat] ✅ Selecionando conversa ${conv.participantName} (${chatKey}). Resetando cursor.`
                                                );
                                                } else {
                                                console.log(`[Chat] ℹ️ Conversa já está selecionada: ${chatKey}`);
                                                }

                                                setSelectedConversation(chatKey);
                                            }}
                                            className={`relative px-4 py-3 cursor-pointer transition-all duration-200 group ${
                                                isSelected
                                                ? "bg-primary/10 border-l-4 border-l-primary"
                                                : "hover:bg-accent/60 active:bg-accent/80 border-l-4 border-l-transparent"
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
                                            {conversations.find((c) => getChatKey(c) === selectedConversation)?.avatar ? (
                                                <AvatarImage 
                                                    src={conversations.find((c) => getChatKey(c) === selectedConversation)!.avatar!}
                                                    alt={
                                                        conversations.find((c) => getChatKey(c) === selectedConversation)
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
                                                                chatId={conversations.find((c) => getChatKey(c) === selectedConversation)?.participantId}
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

            {/* Modal Nova Conversa */}
            <Dialog open={showNewChatModal} onOpenChange={setShowNewChatModal}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <MessageSquarePlus className="h-5 w-5 text-primary" />
                            Nova Conversa
                        </DialogTitle>
                        <DialogDescription>
                            Inicie uma conversa com um novo contato pelo WhatsApp
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-4">
                        {/* Número de telefone */}
                        <div className="space-y-2">
                            <Label htmlFor="phone" className="flex items-center gap-2">
                                <Phone className="h-4 w-4" />
                                Número de Telefone *
                            </Label>
                            <Input
                                id="phone"
                                placeholder="(11) 99999-9999"
                                value={newChatPhone}
                                onChange={(e) => setNewChatPhone(formatPhoneInput(e.target.value))}
                                className="font-mono"
                            />
                            <p className="text-xs text-muted-foreground">
                                Digite o número com DDD. O código do país (55) será adicionado automaticamente.
                            </p>
                        </div>

                        {/* Nome do contato */}
                        <div className="space-y-2">
                            <Label htmlFor="name" className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                Nome do Contato (opcional)
                            </Label>
                            <Input
                                id="name"
                                placeholder="Ex: João Silva"
                                value={newChatName}
                                onChange={(e) => setNewChatName(e.target.value)}
                            />
                            <p className="text-xs text-muted-foreground">
                                Este nome será usado para identificar a conversa.
                            </p>
                        </div>

                        {/* Primeira mensagem */}
                        <div className="space-y-2">
                            <Label htmlFor="message" className="flex items-center gap-2">
                                <Send className="h-4 w-4" />
                                Mensagem Inicial *
                            </Label>
                            <Textarea
                                id="message"
                                placeholder="Olá! Gostaria de falar sobre..."
                                value={newChatMessage}
                                onChange={(e) => setNewChatMessage(e.target.value)}
                                rows={3}
                                className="resize-none"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowNewChatModal(false);
                                setNewChatPhone('');
                                setNewChatName('');
                                setNewChatMessage('');
                            }}
                            disabled={startingNewChat}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleStartNewChat}
                            disabled={startingNewChat || !newChatPhone.trim() || !newChatMessage.trim()}
                            className="flex items-center gap-2"
                        >
                            {startingNewChat ? (
                                <>
                                    <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                                    Enviando...
                                </>
                            ) : (
                                <>
                                    <Send className="h-4 w-4" />
                                    Iniciar Conversa
                                </>
                            )}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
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
