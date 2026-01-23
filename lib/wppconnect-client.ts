/**
 * Cliente para comunicação com o servidor WPPConnect
 *
 * Este arquivo centraliza todas as chamadas para o servidor wppconnect-momento-unico
 */

function sanitizeSessionName(session: string) {
    // mantém somente letras/números/_/-
    return (session || "default").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  }
  
  /**
   * Obtém a URL base do WPPConnect baseado no ambiente
   * - Prioridade 1: WPPCONNECT_BASE_URL (variável de ambiente explícita)
   * - Prioridade 2: Produção (Vercel) - usa URL de produção
   * - Prioridade 3: Desenvolvimento local
   */
  function getWppConnectBaseUrl(): string {
    if (process.env.WPPCONNECT_BASE_URL) {
      const url = process.env.WPPCONNECT_BASE_URL.replace(/\/$/, "");
      console.log("[WPPConnect] Usando WPPCONNECT_BASE_URL:", url);
      return url;
    }
  
    if (
      process.env.VERCEL ||
      process.env.VERCEL_URL ||
      (process.env.NODE_ENV === "production" &&
        !process.env.NEXT_PUBLIC_APP_URL?.includes("localhost"))
    ) {
      const url = "https://wppmomentounico.solidtech.digital";
      console.log("[WPPConnect] Ambiente de produção detectado, usando:", url);
      return url;
    }
  
    const url = "http://localhost:3007";
    console.log("[WPPConnect] Ambiente de desenvolvimento, usando:", url);
    return url;
  }
  
  const WPPCONNECT_BASE_URL = getWppConnectBaseUrl();
  const DEFAULT_SESSION = process.env.WPPCONNECT_SESSION || "default";
  
  interface WppConnectResponse<T = any> {
    status: boolean;
    message?: string;
    data?: T;
    [key: string]: any;
  }
  
  interface ConnectionStatus {
    status: boolean;
    message?: string;
    connectionState?: "CONNECTED" | "QRCODE" | "DISCONNECTED" | "CREATING" | "UNKNOWN";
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
      this.baseUrl = (baseUrl || WPPCONNECT_BASE_URL).replace(/\/$/, "");
      this.session = sanitizeSessionName(session || DEFAULT_SESSION);
    }
  
    private isConnectionError(error: any) {
      return (
        error?.code === "ECONNREFUSED" ||
        error?.message?.includes("fetch failed") ||
        error?.cause?.code === "ECONNREFUSED" ||
        (error?.name === "AggregateError" && error?.errors?.some((e: any) => e.code === "ECONNREFUSED"))
      );
    }

    /**
     * Detecta se o erro é relacionado a frame desconectado do Puppeteer
     * Isso acontece quando o WhatsApp é desconectado pelo aplicativo
     */
    private isDetachedFrameError(error: any): boolean {
      const errorMessage = error?.message || error?.error || "";
      const errorBody = typeof error === "string" ? error : "";
      
      return (
        errorMessage.includes("Attempted to use detached Frame") ||
        errorMessage.includes("detached Frame") ||
        errorBody.includes("Attempted to use detached Frame") ||
        errorBody.includes("detached Frame")
      );
    }
  
    private connectionErrorMessage() {
      const baseUrl = this.baseUrl || WPPCONNECT_BASE_URL;
      const isProduction = baseUrl.startsWith("https://") && !baseUrl.includes("localhost");
  
      return isProduction
        ? `Servidor WPPConnect não está disponível em ${baseUrl}. Verifique se o servidor está rodando.`
        : "Servidor WPPConnect não está disponível. Verifique se o servidor está rodando localmente.";
    }
  
    /**
     * Verifica o status da conexão WhatsApp
     *
     * IMPORTANTE:
     * No seu WPPConnect (examples/rest/index.js) a rota que você confirmou funcionando é:
     * GET /:session/getconnectionstatus
     */
    async getConnectionStatus(sessionName?: string): Promise<ConnectionStatus> {
      const session = sanitizeSessionName(sessionName || this.session);
  
      const url = `${this.baseUrl}/${session}/getconnectionstatus`;
  
      try {
        const response = await fetch(url, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
  
        if (response.status === 404) {
          return {
            status: false,
            connectionState: "DISCONNECTED",
            message: "Sessão não encontrada",
            session,
          };
        }
  
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          
          // Detecta erro de frame desconectado
          if (this.isDetachedFrameError(body)) {
            console.warn("[WPPConnect] Frame desconectado detectado. Sessão precisa ser recriada.");
            return {
              status: false,
              connectionState: "DISCONNECTED",
              message: "WhatsApp foi desconectado. Reconecte para continuar.",
              session,
            };
          }
          
          console.error("[WPPConnect getConnectionStatus] Failed", {
            url,
            status: response.status,
            body,
          });
          throw new Error(`HTTP error! status: ${response.status} body: ${body}`);
        }
  
        return await response.json();
      } catch (error: any) {
        if (this.isConnectionError(error)) {
          return {
            status: false,
            connectionState: "DISCONNECTED",
            message: this.connectionErrorMessage(),
            session,
          };
        }
  
        console.error("Erro ao verificar status:", error);
        throw error;
      }
    }
  
    /**
     * Obtém o QR Code para conexão
     *
     * GET /:session/getqrcode
     * Observação: seu WPPConnect pode retornar 404 enquanto ainda não existe QR.
     * Isso NÃO deve virar erro fatal.
     */
    async getQRCode(sessionName?: string): Promise<ConnectionStatus> {
      const session = sanitizeSessionName(sessionName || this.session);
  
      const url = `${this.baseUrl}/${session}/getqrcode`;
  
      try {
        const response = await fetch(url, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
  
        // 404 = QR ainda não está pronto (comportamento esperado no seu backend)
        if (response.status === 404) {
          const data = await response.json().catch(() => ({}));
          return {
            status: false,
            connectionState: "CREATING",
            message: data?.message || "QR Code ainda não disponível. Aguarde...",
            session,
          };
        }
  
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          console.error("[WPPConnect getQRCode] Failed", {
            url,
            status: response.status,
            body,
          });
          throw new Error(`HTTP error! status: ${response.status} body: ${body}`);
        }
  
        return await response.json();
      } catch (error: any) {
        if (this.isConnectionError(error)) {
          throw new Error(this.connectionErrorMessage());
        }
        console.error("Erro ao obter QR Code:", error);
        throw error;
      }
    }
  
    /**
     * Cria uma nova sessão (inicia a conexão)
     *
     * POST /:session/createsession
     */
    async createSession(sessionName?: string): Promise<WppConnectResponse> {
      const session = sanitizeSessionName(sessionName || this.session);
  
      const url = `${this.baseUrl}/${session}/createsession`;
  
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
  
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          console.error("[WPPConnect createSession] Failed", {
            url,
            status: response.status,
            body,
          });
          throw new Error(`HTTP error! status: ${response.status} body: ${body}`);
        }
  
        return await response.json();
      } catch (error: any) {
        console.error("Erro ao criar sessão:", error);
  
        if (this.isConnectionError(error)) {
          throw new Error(this.connectionErrorMessage());
        }
  
        throw error;
      }
    }
  
    /**
     * Desconecta e limpa uma sessão
     *
     * DELETE /:session/cleansession
     */
    async disconnectSession(sessionName?: string): Promise<WppConnectResponse> {
      const session = sanitizeSessionName(sessionName || this.session);
  
      const url = `${this.baseUrl}/${session}/cleansession`;
  
      try {
        const response = await fetch(url, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
  
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          console.error("[WPPConnect disconnectSession] Failed", {
            url,
            status: response.status,
            body,
          });
          throw new Error(`HTTP error! status: ${response.status} body: ${body}`);
        }
  
        return await response.json();
      } catch (error: any) {
        console.error("Erro ao desconectar sessão:", error);
  
        if (this.isConnectionError(error)) {
          throw new Error(this.connectionErrorMessage());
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
      const session = sanitizeSessionName(sessionName || this.session);
      const url = `${this.baseUrl}/${session}/sendmessage`;
  
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            telnumber: phoneNumber,
            message,
          }),
        });
  
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          
          // Detecta erro de frame desconectado
          if (this.isDetachedFrameError(body)) {
            console.warn("[WPPConnect] Frame desconectado ao enviar mensagem. Sessão precisa ser recriada.");
            throw new Error("WhatsApp foi desconectado. Por favor, reconecte o WhatsApp para continuar enviando mensagens.");
          }
          
          console.error("[WPPConnect sendMessage] Failed", {
            url,
            status: response.status,
            body,
          });
          throw new Error(`HTTP error! status: ${response.status} body: ${body}`);
        }
  
        return await response.json();
      } catch (error) {
        console.error("Erro ao enviar mensagem:", error);
        throw error;
      }
    }
  
    /**
     * Obtém o histórico de mensagens de um chat
     * @param chatId ID do chat
     * @param amount Quantidade de mensagens (padrão: 50)
     * @param sessionName Nome da sessão
     * @param hoursAgo Quantas horas atrás buscar (padrão: 24 horas = 1 dia)
     */
    async getChatHistory(
        chatId: string,
        amount: number = 50,
        sessionName?: string,
        hoursAgo: number = 24
      ): Promise<WppConnectResponse<Message[]>> {
        const session = sanitizeSessionName(sessionName || this.session);
      
        // ✅ Adiciona parâmetro hoursAgo para otimizar busca
        const url = `${this.baseUrl}/${session}/history?chatId=${encodeURIComponent(chatId)}&amount=${amount}&hoursAgo=${hoursAgo}`;
      
        const controller = new AbortController();
        // ✅ Reduzido para 6 segundos para polling mais rápido e evitar esperas longas
        const timeout = setTimeout(() => controller.abort(), 6_000);
      
        try {
          const response = await fetch(url, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            signal: controller.signal,
          });
      
          if (!response.ok) {
            const body = await response.text().catch(() => "");
            
            // Detecta erro de frame desconectado
            if (this.isDetachedFrameError(body)) {
              console.warn("[WPPConnect] Frame desconectado ao buscar histórico. Sessão precisa ser recriada.");
              throw new Error("WhatsApp foi desconectado. Por favor, reconecte o WhatsApp.");
            }
            
            console.error("[WPPConnect getChatHistory] Failed", { url, status: response.status, body });
            throw new Error(`HTTP error! status: ${response.status} body: ${body}`);
          }
      
          return await response.json();
        } catch (error: any) {
          if (error?.name === "AbortError") {
            // ✅ Retorna resposta vazia em vez de erro para não quebrar o polling
            console.warn(`[WPPConnect] Timeout ao buscar histórico para ${chatId}. Retornando vazio.`);
            return {
              status: false,
              message: "Timeout ao buscar histórico. Tentando novamente...",
              messages: [],
              data: []
            };
          }
          console.error("Erro ao obter histórico:", error);
          throw error;
        } finally {
          clearTimeout(timeout);
        }
      }
      
  
    /**
     * Envia uma imagem
     */
    async sendImage(
      phoneNumber: string,
      imagePath: string,
      filename: string = "imagem.jpg",
      caption: string = "",
      sessionName?: string
    ): Promise<WppConnectResponse<string>> {
      const session = sanitizeSessionName(sessionName || this.session);
      const url = `${this.baseUrl}/${session}/sendimage`;
  
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            telnumber: phoneNumber,
            imagePath,
            filename,
            caption,
          }),
        });
  
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          console.error("[WPPConnect sendImage] Failed", {
            url,
            status: response.status,
            body,
          });
          throw new Error(`HTTP error! status: ${response.status} body: ${body}`);
        }
  
        return await response.json();
      } catch (error) {
        console.error("Erro ao enviar imagem:", error);
        throw error;
      }
    }
  
    /**
     * Envia um arquivo/documento
     */
    async sendFile(
      phoneNumber: string,
      filePath: string,
      filename: string = "documento.pdf",
      caption: string = "",
      sessionName?: string
    ): Promise<WppConnectResponse<string>> {
      const session = sanitizeSessionName(sessionName || this.session);
      const url = `${this.baseUrl}/${session}/senddocument`;
  
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            telnumber: phoneNumber,
            filePath,
            filename,
            caption,
          }),
        });
  
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          console.error("[WPPConnect sendFile] Failed", {
            url,
            status: response.status,
            body,
          });
          throw new Error(`HTTP error! status: ${response.status} body: ${body}`);
        }
  
        return await response.json();
      } catch (error) {
        console.error("Erro ao enviar arquivo:", error);
        throw error;
      }
    }
  
    /**
     * Lista todos os chats (substitui getAllChats que está deprecated)
     */
    async listChats(sessionName?: string): Promise<WppConnectResponse<Chat[]>> {
      const session = sanitizeSessionName(sessionName || this.session);
      const url = `${this.baseUrl}/${session}/getallchats`;
  
      // ✅ Timeout de 15 segundos para produção (Vercel tem timeout de 10s, mas precisamos de margem)
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15_000);
  
      try {
        const response = await fetch(url, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });
  
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          
          // Detecta erro de frame desconectado
          if (this.isDetachedFrameError(body)) {
            console.warn("[WPPConnect] Frame desconectado ao buscar chats. Sessão precisa ser recriada.");
            return {
              status: false,
              chats: [],
              message: "WhatsApp foi desconectado. Por favor, reconecte o WhatsApp.",
            };
          }
          
          console.error("[WPPConnect listChats] Failed", {
            url,
            status: response.status,
            body,
          });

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
        // ✅ Trata timeout especificamente
        if (error?.name === "AbortError") {
          console.warn("[WPPConnect] Timeout ao buscar chats. Retornando lista vazia.");
          return {
            status: false,
            chats: [],
            message: "Timeout ao buscar chats. O servidor pode estar sobrecarregado.",
          };
        }
        // Detecta erro de frame desconectado no catch também
        if (this.isDetachedFrameError(error)) {
          console.warn("[WPPConnect] Frame desconectado detectado no catch. Sessão precisa ser recriada.");
          return {
            status: false,
            chats: [],
            message: "WhatsApp foi desconectado. Por favor, reconecte o WhatsApp.",
          };
        }

        if (!this.isConnectionError(error)) {
          console.error("Erro ao obter chats:", error);
        }

        if (this.isConnectionError(error)) {
          return {
            status: false,
            chats: [],
            message: this.connectionErrorMessage(),
          };
        }

        return {
          status: false,
          chats: [],
          message: error?.message || "Erro ao buscar chats",
        };
      } finally {
        clearTimeout(timeout);
      }
    }

    /**
     * @deprecated Use listChats() instead. Este método será removido em versões futuras.
     */
    async getAllChats(sessionName?: string): Promise<WppConnectResponse<Chat[]>> {
      return this.listChats(sessionName);
    }
  }
  
  // Exporta uma instância singleton
  export const wppConnectClient = new WppConnectClient();
  export default WppConnectClient;
  