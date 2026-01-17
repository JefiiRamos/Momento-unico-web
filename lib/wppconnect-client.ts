/**
 * Cliente para comunicação com o servidor WPPConnect
 * 
 * Este arquivo centraliza todas as chamadas para o servidor wppconnect-momento-unico
 */

import https from 'https';
import http from 'http';

/**
 * Obtém a URL base do WPPConnect baseado no ambiente
 * - Se WPPCONNECT_BASE_URL estiver definida, usa ela
 * - Se estiver em produção (Vercel), usa a URL de produção
 * - Caso contrário, usa localhost para desenvolvimento
 */
function getWppConnectBaseUrl(): string {
  // Prioridade 1: Variável de ambiente explícita
  if (process.env.WPPCONNECT_BASE_URL) {
    return process.env.WPPCONNECT_BASE_URL;
  }
  
  // Prioridade 2: Produção (Vercel)
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    return 'https://wpcmomentounico.solidtech.digital';
  }
  
  // Prioridade 3: Desenvolvimento local
  return 'http://localhost:3007';
}

/**
 * Função helper para fazer fetch ignorando erros de certificado SSL quando necessário
 * Isso é necessário quando o certificado SSL não corresponde ao hostname
 */
export async function customFetch(url: string, options: RequestInit = {}): Promise<Response> {
  try {
    // Tenta fazer fetch normal primeiro
    return await fetch(url, options);
  } catch (error: any) {
    // Se for erro de certificado SSL, tenta com validação desabilitada
    const isSSLError = 
      error.code === 'ERR_TLS_CERT_ALTNAME_INVALID' ||
      error.code === 'ERR_TLS_CERT_INVALID' ||
      error.message?.includes('certificate') ||
      error.cause?.code === 'ERR_TLS_CERT_ALTNAME_INVALID' ||
      error.cause?.code === 'ERR_TLS_CERT_INVALID';

    if (isSSLError && url.startsWith('https://')) {
      // Usa o módulo https do Node.js com rejectUnauthorized: false
      return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        
        // Prepara headers
        const headers: Record<string, string> = {};
        if (options.headers) {
          if (options.headers instanceof Headers) {
            options.headers.forEach((value, key) => {
              headers[key] = value;
            });
          } else if (Array.isArray(options.headers)) {
            options.headers.forEach(([key, value]) => {
              headers[key] = value;
            });
          } else {
            Object.assign(headers, options.headers);
          }
        }

        const requestOptions: https.RequestOptions = {
          hostname: urlObj.hostname,
          port: urlObj.port || 443,
          path: urlObj.pathname + urlObj.search,
          method: options.method || 'GET',
          headers: headers,
          rejectUnauthorized: false, // Ignora erros de certificado SSL
        };

        const req = https.request(requestOptions, (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk) => {
            chunks.push(chunk);
          });
          res.on('end', () => {
            const data = Buffer.concat(chunks);
            const response = new Response(data, {
              status: res.statusCode || 200,
              statusText: res.statusMessage || 'OK',
              headers: res.headers as HeadersInit,
            });
            resolve(response);
          });
        });

        req.on('error', (err) => {
          reject(err);
        });

        // Envia body se existir
        if (options.body) {
          if (typeof options.body === 'string') {
            req.write(options.body);
          } else if (options.body instanceof Buffer) {
            req.write(options.body);
          } else if (options.body instanceof ArrayBuffer) {
            req.write(Buffer.from(options.body));
          } else {
            req.write(JSON.stringify(options.body));
          }
        }

        req.end();
      });
    }
    
    // Se não for erro SSL, propaga o erro original
    throw error;
  }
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
            const response = await customFetch(`${this.baseUrl}/${session}/status`, {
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
                return {
                    status: false,
                    connectionState: 'DISCONNECTED',
                    message: 'Servidor WPPConnect não está disponível. Verifique se o servidor está rodando na porta 3007.',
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
            const response = await customFetch(`${this.baseUrl}/${session}/getqrcode`, {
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
            const response = await customFetch(`${this.baseUrl}/${session}/createsession`, {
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
            if (error.code === 'ECONNREFUSED' || error.message?.includes('fetch failed')) {
                throw new Error('Servidor WPPConnect não está disponível. Inicie o servidor na porta 3007 antes de conectar.');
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
            const response = await customFetch(`${this.baseUrl}/${session}/cleansession`, {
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
            const response = await customFetch(`${this.baseUrl}/${session}/sendmessage`, {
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
            const response = await customFetch(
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
            const response = await customFetch(`${this.baseUrl}/${session}/sendimage`, {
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
            const response = await customFetch(`${this.baseUrl}/${session}/senddocument`, {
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
        const url = `${this.baseUrl}/${session}/getallchats`;
        
        // Log para debug - mostra a URL completa que está sendo chamada
        if (process.env.NODE_ENV === 'development') {
            console.log('[WPPConnect Client] Buscando chats na URL:', url);
        }
        
        try {
            const response = await customFetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            // Para erros HTTP (500, 503, etc), retorna objeto com status false em vez de lançar erro
            if (!response.ok) {
                const errorText = await response.text().catch(() => '');
                let errorData: any = {};
                try {
                    errorData = JSON.parse(errorText);
                } catch {
                    errorData = { message: errorText || `Erro do servidor WPPConnect (status ${response.status})` };
                }
                
                // Detecta se é erro 404 (endpoint não existe)
                if (response.status === 404) {
                    const isHtmlError = errorText.includes('<!DOCTYPE html>') || errorText.includes('<html>');
                    const errorMessage = isHtmlError 
                        ? `Endpoint não encontrado no servidor WPPConnect. O servidor precisa usar o arquivo completo 'examples/rest/index.js' ao invés de 'src/server.ts'. Verifique o arquivo SERVIDOR-PRODUCAO.md para instruções.`
                        : (errorData.message || 'Endpoint não encontrado no servidor WPPConnect');
                    
                    // Log para debug
                    console.error('[WPPConnect Client] Erro 404 - Endpoint não encontrado:', {
                        url: url,
                        status: response.status,
                        error: errorMessage,
                    });
                    
                    return {
                        status: false,
                        chats: [],
                        message: errorMessage,
                    };
                }
                
                // Log para debug
                if (process.env.NODE_ENV === 'development') {
                    console.error('[WPPConnect Client] Erro ao buscar chats:', {
                        status: response.status,
                        url: url,
                        error: errorData,
                    });
                }
                
                return {
                    status: false,
                    chats: [],
                    message: errorData.message || `Erro do servidor WPPConnect (status ${response.status})`,
                };
            }

            const data = await response.json();
            
            // Log para debug
            if (process.env.NODE_ENV === 'development') {
                console.log('[WPPConnect Client] Resposta getAllChats:', {
                    status: data.status,
                    chatsCount: data.chats?.length || 0,
                    total: data.total,
                    message: data.message,
                });
            }
            
            // Garante que sempre retorna um array, mesmo se data.chats for undefined ou null
            const chats = Array.isArray(data.chats) ? data.chats : [];
            
            return {
                status: data.status !== false, // Se status não for explicitamente false, considera true
                chats: chats,
                message: data.message,
            };
        } catch (error: any) {
            // Log para debug
            if (process.env.NODE_ENV === 'development') {
                console.error('[WPPConnect Client] Erro ao obter chats:', error);
            }
            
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
