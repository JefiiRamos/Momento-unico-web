import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { getCurrentUserSessionName } from "@/lib/whatsapp-session-helper";

export const maxDuration = 60; // pode manter alto, mas agora a rota falha rápido quando necessário

/**
 * ✅ CACHE + DEDUPE para reduzir carga no WPPConnect
 * - Front faz polling (às vezes a cada 1s)
 * - Sem cache/dedupe, isso derruba o WPPConnect e gera 504
 */
type CachedChats = {
  payload: any;
  expiresAt: number;
};

const CHATS_TTL_MS = 5_000;       // 5s (pode subir para 10s se quiser)
const WPP_TIMEOUT_MS = 8_000;     // 8s (mantém compatível com seu ambiente)

const chatsCache = new Map<string, CachedChats>();
const inFlight = new Map<string, Promise<any>>();

function isExpired(entry: CachedChats) {
  return Date.now() > entry.expiresAt;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  const timeoutPromise = new Promise<T>((_, reject) => {
    setTimeout(() => reject(new Error("TIMEOUT")), timeoutMs);
  });
  return await Promise.race([promise, timeoutPromise]);
}

async function listChatsSafe(sessionName: string): Promise<any> {
  // 1) Cache válido
  const cached = chatsCache.get(sessionName);
  if (cached && !isExpired(cached)) {
    return cached.payload;
  }

  // 2) Deduplica chamadas concorrentes
  const existing = inFlight.get(sessionName);
  if (existing) return existing;

  // 3) Faz uma única chamada ao WPPConnect (com timeout)
  const p = (async () => {
    try {
      const payload = await withTimeout(
        wppConnectClient.listChats(sessionName),
        WPP_TIMEOUT_MS
      );

      // salva cache
      chatsCache.set(sessionName, {
        payload,
        expiresAt: Date.now() + CHATS_TTL_MS,
      });

      return payload;
    } finally {
      inFlight.delete(sessionName);
    }
  })();

  inFlight.set(sessionName, p);
  return p;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    const sessionName = await getCurrentUserSessionName();
    if (!sessionName) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    // ✅ NÃO chama getConnectionStatus aqui (isso estava gerando 504)
    // Apenas tenta listar chats; se WPPConnect estiver indisponível, retorna vazio (200).
    let chatsResponse: any;
    try {
      console.log(`[WhatsApp Chats] Buscando chats para sessão: ${sessionName}`);
      chatsResponse = await listChatsSafe(sessionName);
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : String(err);

      if (msg === "TIMEOUT" || msg.toLowerCase().includes("timeout")) {
        console.warn(`[WhatsApp Chats] Timeout ao listar chats para ${sessionName}`);
        return NextResponse.json(
          {
            chats: [],
            message: "Timeout ao buscar conversas. O servidor pode estar sobrecarregado.",
          },
          { status: 200 }
        );
      }

      console.warn(`[WhatsApp Chats] Falha ao listar chats (${sessionName}):`, err);
      return NextResponse.json(
        {
          chats: [],
          message: "WPPConnect indisponível no momento. Tente novamente.",
        },
        { status: 200 }
      );
    }

    // ✅ Valida resposta
    if (!chatsResponse) {
      console.warn(`[WhatsApp Chats] Resposta inválida:`, chatsResponse);
      return NextResponse.json(
        {
          chats: [],
          message: "Resposta inválida do servidor",
        },
        { status: 200 }
      );
    }

    // (Opcional) log parcial
    try {
      console.log(
        `[WhatsApp Chats] Resposta RAW do WPPConnect:`,
        JSON.stringify(chatsResponse, null, 2).substring(0, 1000)
      );
    } catch {}

    // ✅ Garante que chats é um array
    const rawChats = Array.isArray(chatsResponse.chats) ? chatsResponse.chats : [];

    console.log(`[WhatsApp Chats] Total de chats recebidos do WPPConnect: ${rawChats.length}`);

    if (rawChats.length === 0) {
      console.log(`[WhatsApp Chats] Nenhum chat encontrado para sessão: ${sessionName}`);
      return NextResponse.json(
        {
          chats: [],
          message: chatsResponse.message || "Nenhuma conversa encontrada",
        },
        { status: 200 }
      );
    }

    if (rawChats.length > 0) {
      try {
        console.log(
          `[WhatsApp Chats] Exemplo de chat recebido (primeiro):`,
          JSON.stringify(rawChats[0], null, 2).substring(0, 800)
        );
      } catch {}
    }

    console.log(`[WhatsApp Chats] Formatando ${rawChats.length} chats...`);

    const formattedChats = rawChats
      .filter((chat: any) => {
        if (!chat) {
          console.warn(`[WhatsApp Chats] Chat inválido encontrado:`, chat);
          return false;
        }
        return true;
      })
      .map((chat: any, index: number) => {
        // ✅ Extrai chatId (serializado)
        let chatId = "";
        if (chat.id) {
          if (typeof chat.id === "object" && chat.id !== null) {
            chatId = chat.id._serialized || chat.id.id || String(chat.id);
          } else if (typeof chat.id === "string") {
            chatId = chat.id;
          } else {
            chatId = String(chat.id);
          }
        }

        if (!chatId) {
          chatId =
            chat.chatId ||
            chat.contact?.id?._serialized ||
            chat.contact?.id ||
            `chat-${index}`;

          if (chatId === `chat-${index}`) {
            console.warn(`[WhatsApp Chats] Chat ${index} sem ID válido, usando fallback:`, {
              hasId: !!chat.id,
              hasChatId: !!chat.chatId,
              hasContact: !!chat.contact,
            });
          }
        }

        const chatName =
          chat.name ||
          chat.contact?.name ||
          chat.contact?.pushname ||
          chat.contact?.shortName ||
          (chat.isGroup && chat.groupMetadata?.subject) ||
          (chat.isGroup && chat.groupMetadata?.name) ||
          chatId.split("@")[0] ||
          "Desconhecido";

        const avatar =
          chat.profilePicUrl ||
          chat.contact?.profilePicUrl ||
          (chat.isGroup && chat.groupMetadata?.pic) ||
          undefined;

        // last message
        let lastMsgObj: any = null;
        let lastMessageString = "";

        if (chat.lastMessage && typeof chat.lastMessage === "object" && chat.lastMessage !== null) {
          lastMsgObj = chat.lastMessage;
        } else if (chat.msgs && Array.isArray(chat.msgs) && chat.msgs.length > 0) {
          lastMsgObj = chat.msgs[chat.msgs.length - 1] || chat.msgs[0];
        } else if (chat.lastMessage && typeof chat.lastMessage === "string") {
          lastMessageString = chat.lastMessage;
        } else if (chat.lastMessagePreview) {
          lastMessageString = chat.lastMessagePreview;
        }

        const msgType =
          lastMsgObj?.type ||
          lastMsgObj?.message?.type ||
          lastMsgObj?.msgType ||
          "";

        const lastMessageBody =
          lastMsgObj?.body ||
          lastMsgObj?.caption ||
          lastMsgObj?.text ||
          lastMsgObj?.content ||
          lastMsgObj?.message?.body ||
          lastMsgObj?.message?.caption ||
          lastMsgObj?.message?.text ||
          lastMsgObj?.message?.content ||
          lastMessageString ||
          "";

        let lastMessageType: "text" | "file" | "audio" | "image" | undefined = undefined;
        let lastMessageFilename: string | undefined = undefined;
        let lastMessageAudioDuration: number | undefined = undefined;

        const hasMedia =
          lastMsgObj?.hasMedia ||
          lastMsgObj?.mimetype ||
          lastMsgObj?.mediaUrl ||
          lastMsgObj?.message?.hasMedia ||
          lastMsgObj?.message?.mimetype;

        const mimeType =
          lastMsgObj?.mimetype ||
          lastMsgObj?.message?.mimetype ||
          lastMsgObj?.document?.mimetype ||
          lastMsgObj?.video?.mimetype ||
          lastMsgObj?.audio?.mimetype ||
          lastMsgObj?.image?.mimetype ||
          "";

        if (msgType === "document" || msgType === "video" || (msgType === "image" && mimeType.startsWith("application/"))) {
          lastMessageType = "file";
          lastMessageFilename =
            lastMsgObj?.filename ||
            lastMsgObj?.document?.filename ||
            lastMsgObj?.media?.filename ||
            lastMsgObj?.message?.filename ||
            "Arquivo";
        } else if (msgType === "ptt" || msgType === "audio") {
          lastMessageType = "audio";
          lastMessageAudioDuration =
            lastMsgObj?.seconds ||
            lastMsgObj?.duration ||
            lastMsgObj?.audio?.seconds ||
            lastMsgObj?.message?.seconds ||
            undefined;
        } else if (msgType === "image" || msgType === "sticker") {
          lastMessageType = "image";
        } else if (hasMedia) {
          if (mimeType.startsWith("image/")) {
            lastMessageType = "image";
          } else if (
            mimeType.startsWith("video/") ||
            mimeType.startsWith("audio/") ||
            mimeType.startsWith("application/")
          ) {
            lastMessageType = "file";
            lastMessageFilename =
              lastMsgObj?.filename ||
              lastMsgObj?.document?.filename ||
              lastMsgObj?.media?.filename ||
              lastMsgObj?.message?.filename ||
              "Arquivo";
          }
        }

        if (!lastMessageType && lastMessageBody && lastMessageBody.trim() !== "") {
          lastMessageType = "text";
        }

        const lastMessageTime = lastMsgObj?.timestamp
          ? new Date(lastMsgObj.timestamp * 1000)
          : (lastMsgObj?.t || lastMsgObj?.message?.timestamp)
          ? new Date((lastMsgObj.t || lastMsgObj.message.timestamp) * 1000)
          : chat.timestamp
          ? new Date(chat.timestamp * 1000)
          : chat.lastMessageTime
          ? (typeof chat.lastMessageTime === "number"
              ? new Date(chat.lastMessageTime * 1000)
              : new Date(chat.lastMessageTime))
          : undefined;

        return {
          id: chatId,
          participantId: chatId,
          participantName: chatName,
          participantRole: chat.isGroup ? "GROUP" : "CLIENTE",
          lastMessage: lastMessageBody?.trim() ? lastMessageBody.trim() : undefined,
          lastMessageType,
          lastMessageFilename,
          lastMessageAudioDuration,
          lastMessageTime,
          unreadCount: chat.unreadCount || chat.unreadCount === 0 ? chat.unreadCount : 0,
          avatar,
          archived: chat.archive || chat.archived || false,
        };
      });

      type FormattedChat = {
  id: string;
  participantId: string;
  participantName: string;
  participantRole: string;
  lastMessage?: string;
  lastMessageType?: "text" | "file" | "audio" | "image";
  lastMessageFilename?: string;
  lastMessageAudioDuration?: number;
  lastMessageTime?: Date;
  unreadCount: number;
  avatar?: string;
  archived?: boolean;
};


  const sortedChats = formattedChats.sort(
    (a: any, b: any) => {
      if (!a.lastMessageTime && !b.lastMessageTime) return 0;
      if (!a.lastMessageTime) return 1;
      if (!b.lastMessageTime) return -1;

      try {
        const timeA =
          a.lastMessageTime instanceof Date
            ? a.lastMessageTime.getTime()
            : typeof (a.lastMessageTime as any) === "number"
            ? ((a.lastMessageTime as any) > 1000000000000
                ? (a.lastMessageTime as any)
                : (a.lastMessageTime as any) * 1000)
            : new Date(a.lastMessageTime as any).getTime();

        const timeB =
          b.lastMessageTime instanceof Date
            ? b.lastMessageTime.getTime()
            : typeof (b.lastMessageTime as any) === "number"
            ? ((b.lastMessageTime as any) > 1000000000000
                ? (b.lastMessageTime as any)
                : (b.lastMessageTime as any) * 1000)
            : new Date(b.lastMessageTime as any).getTime();

        return timeB - timeA;
      } catch {
        return 0;
      }
    });

    console.log(`[WhatsApp Chats] Retornando ${sortedChats.length} conversas`);
    return NextResponse.json({ chats: sortedChats }, { status: 200 });
  } catch (error: any) {
    const errorMessage = error instanceof Error ? error.message : "Erro ao buscar conversas";
    const errorBody = error?.body || error?.message || "";

    const isDetachedFrame =
      errorMessage.includes("Attempted to use detached Frame") ||
      errorMessage.includes("detached Frame") ||
      String(errorBody).includes("Attempted to use detached Frame") ||
      String(errorBody).includes("detached Frame");

    if (isDetachedFrame) {
      console.warn("[WhatsApp Chats] Frame desconectado detectado. Retornando lista vazia.");
      return NextResponse.json(
        {
          chats: [],
          message: "WhatsApp foi desconectado. Por favor, reconecte o WhatsApp para continuar.",
        },
        { status: 200 }
      );
    }

    const errorString = JSON.stringify(error || {});
    const isWppNotReady =
      errorMessage.includes("WPP is not defined") ||
      errorMessage.includes("Invalid WID") ||
      errorMessage.includes("sendIq called before startComms") ||
      errorMessage.includes("sendiq called before startComms") ||
      String(errorBody).includes("WPP is not defined") ||
      String(errorBody).includes("Invalid WID") ||
      String(errorBody).includes("sendIq called before startComms") ||
      String(errorBody).includes("sendiq called before startComms") ||
      errorString.includes("WPP is not defined") ||
      errorString.includes("Invalid WID") ||
      errorString.includes("sendIq called before startComms") ||
      errorString.includes("sendiq called before startComms");

    if (isWppNotReady) {
      return NextResponse.json(
        {
          chats: [],
          message: "WhatsApp ainda está inicializando. Aguarde alguns segundos...",
        },
        { status: 200 }
      );
    }

    if (
      errorMessage.includes("UND_ERR_CONNECT_TIMEOUT") ||
      errorMessage.includes("Connect Timeout Error") ||
      errorMessage.includes("fetch failed")
    ) {
      return NextResponse.json(
        {
          chats: [],
          message: "WPPConnect indisponível no momento (timeout).",
          error: errorMessage,
        },
        { status: 200 }
      );
    }

    console.error("Erro ao buscar conversas:", error);

    return NextResponse.json(
      {
        chats: [],
        error: errorMessage,
        message: "Erro ao buscar conversas. Tente novamente mais tarde.",
      },
      { status: 500 }
    );
  }
}
