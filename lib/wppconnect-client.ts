/**
 * Cliente para comunicação com o servidor WPPConnect
 * 
 * Este arquivo centraliza todas as chamadas para o servidor wppconnect-momento-unico
 */

/**
 * Obtém a URL base do WPPConnect baseado no ambiente
 * - Prioridade 1: WPPCONNECT_BASE_URL (variável de ambiente explícita)
 * - Prioridade 2: Produção (Vercel) - usa URL de produção
 * - Prioridade 3: Desenvolvimento local
 */
function getWppConnectBaseUrl(): string {
    // Prioridade 1: Variável de ambiente explícita
    if (process.env.WPPCONNECT_BASE_URL) {
        const url = process.env.WPPCONNECT_BASE_URL.replace(/\/$/, ''); // Remove barra final se existir
        console.log('[WPPConnect] Usando WPPCONNECT_BASE_URL:', url);
        return url;
    }
    
    // Prioridade 2: Produção (Vercel ou produção detectada)
    // VERCEL é definido automaticamente pelo Vercel
    // VERCEL_URL contém o domínio do deployment
    if (process.env.VERCEL || process.env.VERCEL_URL || (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_APP_URL?.includes('localhost'))) {
        const url = 'https://wpcmomentounico.solidtech.digital';
        console.log('[WPPConnect] Ambiente de produção detectado, usando:', url);
        return url;
    }
    
    // Prioridade 3: Desenvolvimento local
    const url = 'http://localhost:3007';
    console.log('[WPPConnect] Ambiente de desenvolvimento, usando:', url);
    return url;
}

const WPPCONNECT_BASE_URL = getWppConnectBaseUrl();
const DEFAULT_SESSION = process.env.WPPCONNECT_SESSION || 'default';

interface WppConnectResponse<T = any> {
    status: boolean;
    message?: string;
    data?: T;
    [key: string]: any;
}

interface ConnectionStatus {
    status: boolean;
    message?: string;
    connectionState?: 'CONNECTED' | 'QRCODE' | 'DISCONNECTED' | 'CREATING' | 'UNKNOWN';
    qrcode?: {
        base64Image: string;
        urlCode?: string;
        asciiQR?: string;
        attempts?: number;
    };
    numberInfo?: {
        wid: string;
        id: string;
    };
    session?: string;
}

interface Chat {
    id: string;
    name: string;
    unreadCount: number;
    timestamp: number;
    isGroup: boolean;
    profilePicUrl?: string;
    lastMessage?: string;
}

interface Message {
    id: string;
    body?: string;
    type: string;
    from: string;
    to: string;
    timestamp: number;
    isFromMe: boolean;
    sender?: {
        id: string;
        name: string;
        pushname?: string;
        profilePicUrl?: string;
    };
}

class WppConnectClient {
    private baseUrl: string;
    private session: string;

    constructor(baseUrl?: string, session?: string) {
        this.baseUrl = baseUrl || WPPCONNECT_BASE_URL;
        this.session = session || DEFAULT_SESSION;
    }

    /**
     * Verifica o status da conexão WhatsApp
     */
    async getConnectionStatus(sessionName?: string): Promise<ConnectionStatus> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(`${this.baseUrl}/${session}/status`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            // 404 significa que a sessão não existe (comportamento esperado)
            if (response.status === 404) {
                return {
                    status: false,
                    connectionState: 'DISCONNECTED',
                    message: 'Sessão não encontrada',
                    session: session,
                };
            }

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error: any) {
            // Verifica se é erro de conexão antes de logar
            const isConnectionError = 
                error.code === 'ECONNREFUSED' || 
                error.message?.includes('fetch failed') ||
                error.cause?.code === 'ECONNREFUSED' ||
                (error.cause && typeof error.cause === 'object' && 'code' in error.cause && error.cause.code === 'ECONNREFUSED') ||
                (error.name === 'AggregateError' && error.errors?.some((e: any) => e.code === 'ECONNREFUSED'));
            
            if (isConnectionError) {
                // Não loga erros de conexão conhecidos (servidor não disponível)
                const baseUrl = this.baseUrl || WPPCONNECT_BASE_URL;
                const isProduction = baseUrl.includes('https://') && !baseUrl.includes('localhost');
                const errorMessage = isProduction 
                    ? `Servidor WPPConnect não está disponível em ${baseUrl}. Verifique se o servidor está rodando.`
                    : 'Servidor WPPConnect não está disponível. Verifique se o servidor está rodando na porta 3007.';
                
                return {
                    status: false,
                    connectionState: 'DISCONNECTED',
                    message: errorMessage,
                };
            }
            
            // Só loga erros desconhecidos
            console.error('Erro ao verificar status:', error);
            throw error;
        }
    }

    /**
     * Obtém o QR Code para conexão
     */
    async getQRCode(sessionName?: string): Promise<ConnectionStatus> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(`${this.baseUrl}/${session}/getqrcode`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            // 404 significa que o QR Code ainda não está disponível (comportamento esperado)
            if (response.status === 404) {
                const data = await response.json().catch(() => ({}));
                return {
                    status: false,
                    connectionState: 'CREATING',
                    message: data.message || 'QR Code ainda não disponível. Aguarde...',
                    qrcode: undefined,
                };
            }

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error: any) {
            console.error('Erro ao obter QR Code:', error);
            if (error.code === 'ECONNREFUSED' || error.message?.includes('fetch failed')) {
                throw new Error('Servidor WPPConnect não está disponível. Verifique se o servidor está rodando.');
            }
            throw error;
        }
    }

    /**
     * Cria uma nova sessão (inicia a conexão)
     */
    async createSession(sessionName?: string): Promise<WppConnectResponse> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(`${this.baseUrl}/${session}/createsession`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error: any) {
            console.error('Erro ao criar sessão:', error);
            const isConnectionError = error.code === 'ECONNREFUSED' || 
                                      error.message?.includes('fetch failed') ||
                                      error.cause?.code === 'ECONNREFUSED';
            
            if (isConnectionError) {
                const baseUrl = this.baseUrl || WPPCONNECT_BASE_URL;
                const isProduction = baseUrl.includes('https://') && !baseUrl.includes('localhost');
                const errorMessage = isProduction 
                    ? `Servidor WPPConnect não está disponível em ${baseUrl}. Verifique se o servidor está rodando.`
                    : 'Servidor WPPConnect não está disponível. Inicie o servidor na porta 3007 antes de conectar.';
                throw new Error(errorMessage);
            }
            throw error;
        }
    }

    /**
     * Desconecta e limpa uma sessão
     */
    async disconnectSession(sessionName?: string): Promise<WppConnectResponse> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(`${this.baseUrl}/${session}/cleansession`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error: any) {
            console.error('Erro ao desconectar sessão:', error);
            if (error.code === 'ECONNREFUSED' || error.message?.includes('fetch failed')) {
                throw new Error('Servidor WPPConnect não está disponível.');
            }
            throw error;
        }
    }

    /**
     * Envia uma mensagem de texto
     */
    async sendMessage(
        phoneNumber: string,
        message: string,
        sessionName?: string
    ): Promise<WppConnectResponse> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(`${this.baseUrl}/${session}/sendmessage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    telnumber: phoneNumber,
                    message: message,
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Erro ao enviar mensagem:', error);
            throw error;
        }
    }

    /**
     * Obtém o histórico de mensagens de um chat
     */
    async getChatHistory(
        chatId: string,
        amount: number = 50,
        sessionName?: string
    ): Promise<WppConnectResponse<Message[]>> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(
                `${this.baseUrl}/${session}/history?chatId=${encodeURIComponent(chatId)}&amount=${amount}`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Erro ao obter histórico:', error);
            throw error;
        }
    }

    /**
     * Envia uma imagem
     */
    async sendImage(
        phoneNumber: string,
        imagePath: string,
        filename: string = 'imagem.jpg',
        caption: string = '',
        sessionName?: string
    ): Promise<WppConnectResponse<string>> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(`${this.baseUrl}/${session}/sendimage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    telnumber: phoneNumber,
                    imagePath: imagePath,
                    filename: filename,
                    caption: caption,
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Erro ao enviar imagem:', error);
            throw error;
        }
    }

    /**
     * Envia um arquivo/documento
     */
    async sendFile(
        phoneNumber: string,
        filePath: string,
        filename: string = 'documento.pdf',
        caption: string = '',
        sessionName?: string
    ): Promise<WppConnectResponse<string>> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(`${this.baseUrl}/${session}/senddocument`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    telnumber: phoneNumber,
                    filePath: filePath,
                    filename: filename,
                    caption: caption,
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Erro ao enviar arquivo:', error);
            throw error;
        }
    }

    /**
     * Obtém todos os chats
     */
    async getAllChats(sessionName?: string): Promise<WppConnectResponse<Chat[]>> {
        const session = sessionName || this.session;
        try {
            const response = await fetch(`${this.baseUrl}/${session}/getallchats`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            // Para erros HTTP (500, 503, etc), retorna objeto com status false em vez de lançar erro
            if (!response.ok) {
                return {
                    status: false,
                    chats: [],
                    message: `Erro do servidor WPPConnect (status ${response.status})`,
                };
            }

            const data = await response.json();
            return {
                status: data.status || false,
                chats: data.chats || [],
                message: data.message,
            };
        } catch (error: any) {
            // Só loga erros que não são de conexão (para evitar spam)
            if (!(error.code === 'ECONNREFUSED' || error.message?.includes('fetch failed'))) {
                console.error('Erro ao obter chats:', error);
            }
            if (error.code === 'ECONNREFUSED' || error.message?.includes('fetch failed')) {
                return {
                    status: false,
                    chats: [],
                    message: 'Servidor WPPConnect não está disponível. Verifique se o servidor está rodando.',
                };
            }
            return {
                status: false,
                chats: [],
                message: error.message || 'Erro ao buscar chats',
            };
        }
    }
}

// Exporta uma instância singleton
export const wppConnectClient = new WppConnectClient();
export default WppConnectClient;
