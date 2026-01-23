import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { getCurrentUserSessionName } from "@/lib/whatsapp-session-helper";

export const maxDuration = 60; // ✅ Aumenta timeout para 60 segundos para permitir buscar todas as conversas

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    // Obtém o nome da sessão do usuário logado
    const sessionName = await getCurrentUserSessionName();

    if (!sessionName) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    /**
     * ✅ EVITA TIMEOUT / ERRO SENDIQ:
     * Se a sessão não estiver CONNECTED, não tente puxar dados pesados.
     * Retorna vazio (200) para o front não quebrar e não martelar o WPPConnect.
     */
    const conn = await wppConnectClient.getConnectionStatus(sessionName);
    if (!conn?.status || conn.connectionState !== "CONNECTED") {
      return NextResponse.json(
        {
          chats: [],
          connectionState: conn?.connectionState || "UNKNOWN",
          message: conn?.message || "WhatsApp ainda não está conectado",
        },
        { status: 200 }
      );
    }

    // ✅ Busca chats do wppconnect usando a sessão do usuário
    console.log(`[WhatsApp Chats] Buscando chats para sessão: ${sessionName}`);
    const chatsResponse = await wppConnectClient.listChats(sessionName);
    
    console.log(`[WhatsApp Chats] Resposta RAW do WPPConnect:`, JSON.stringify(chatsResponse, null, 2).substring(0, 1000));

    // ✅ Valida resposta
    if (!chatsResponse) {
      console.warn(`[WhatsApp Chats] Resposta inválida:`, chatsResponse);
      return NextResponse.json({
        chats: [],
        message: "Resposta inválida do servidor",
      }, { status: 200 });
    }

    // ✅ Garante que chats é um array - usa exatamente o que o WPPConnect retorna
    const rawChats = Array.isArray(chatsResponse.chats) ? chatsResponse.chats : [];
    
    console.log(`[WhatsApp Chats] Total de chats recebidos do WPPConnect: ${rawChats.length}`);
    
    if (rawChats.length === 0) {
      console.log(`[WhatsApp Chats] Nenhum chat encontrado para sessão: ${sessionName}`);
      return NextResponse.json({
        chats: [],
        message: chatsResponse.message || "Nenhuma conversa encontrada",
      }, { status: 200 });
    }
    
    // ✅ Log do primeiro chat para debug
    if (rawChats.length > 0) {
      console.log(`[WhatsApp Chats] Exemplo de chat recebido (primeiro):`, JSON.stringify(rawChats[0], null, 2).substring(0, 800));
    }

    /**
     * ✅ SIMPLIFICADO: Usa exatamente o formato que o WPPConnect retorna
     * O WPPConnect já serializa os chats com _serializeChatObj
     * Apenas mapeia para o formato esperado pelo frontend
     */
    console.log(`[WhatsApp Chats] Formatando ${rawChats.length} chats...`);
    
    const formattedChats = rawChats
      .filter((chat: any) => {
        // ✅ Filtra apenas chats inválidos (null/undefined)
        if (!chat) {
          console.warn(`[WhatsApp Chats] Chat inválido encontrado:`, chat);
          return false;
        }
        return true; // Aceita todos os chats válidos
      })
      .map((chat: any, index: number) => {
        // ✅ Extrai o ID do chat - WPPConnect serializa com id._serialized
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
        
        // ✅ Se não conseguiu extrair ID, tenta outras propriedades
        if (!chatId) {
          chatId = chat.chatId || chat.contact?.id?._serialized || chat.contact?.id || `chat-${index}`;
          if (chatId === `chat-${index}`) {
            console.warn(`[WhatsApp Chats] Chat ${index} sem ID válido, usando fallback:`, {
              hasId: !!chat.id,
              hasChatId: !!chat.chatId,
              hasContact: !!chat.contact,
            });
          }
        }

      // ✅ Extrai o nome do chat - WPPConnect serializa com contact.name ou groupMetadata.subject
      const chatName =
        chat.name ||
        chat.contact?.name ||
        chat.contact?.pushname ||
        chat.contact?.shortName ||
        (chat.isGroup && chat.groupMetadata?.subject) ||
        (chat.isGroup && chat.groupMetadata?.name) ||
        chatId.split("@")[0] ||
        "Desconhecido";

      // Extrai foto de perfil
      const avatar =
        chat.profilePicUrl ||
        chat.contact?.profilePicUrl ||
        (chat.isGroup && chat.groupMetadata?.pic) ||
        undefined;

      // ✅ Tenta extrair lastMessage - WPPConnect pode ter lastMessage ou msgs
      // Nota: WPPConnect serializa com msgs: null, então lastMessage pode estar em outras propriedades
      let lastMsgObj: any = null;
      let lastMessageString = "";

      // Tenta várias propriedades onde a última mensagem pode estar
      if (chat.lastMessage && typeof chat.lastMessage === "object" && chat.lastMessage !== null) {
        lastMsgObj = chat.lastMessage;
      } else if (chat.msgs && Array.isArray(chat.msgs) && chat.msgs.length > 0) {
        // Se msgs não for null, pega a última mensagem
        lastMsgObj = chat.msgs[chat.msgs.length - 1] || chat.msgs[0];
      } else if (chat.lastMessage && typeof chat.lastMessage === "string") {
        lastMessageString = chat.lastMessage;
      } else if (chat.lastMessagePreview) {
        // WPPConnect pode ter lastMessagePreview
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

      // Detecta tipo da última mensagem (sem precisar baixar mídia)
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

      // ✅ Extrai timestamp da última mensagem - WPPConnect usa timestamp em segundos
      const lastMessageTime = lastMsgObj?.timestamp
        ? new Date(lastMsgObj.timestamp * 1000)
        : (lastMsgObj?.t || lastMsgObj?.message?.timestamp)
        ? new Date((lastMsgObj.t || lastMsgObj.message.timestamp) * 1000)
        : chat.timestamp
        ? new Date(chat.timestamp * 1000)
        : chat.lastMessageTime
        ? (typeof chat.lastMessageTime === 'number' 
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

    // ✅ Retorna TODAS as conversas sem filtro de tempo
    // Ordena por última mensagem (mais recentes primeiro) para melhor UX
    const sortedChats = formattedChats.sort((a, b) => {
      // Chats com lastMessageTime vêm primeiro
      if (!a.lastMessageTime && !b.lastMessageTime) return 0;
      if (!a.lastMessageTime) return 1;
      if (!b.lastMessageTime) return -1;
      
      // Ordena por data (mais recentes primeiro)
      try {
        const timeA = a.lastMessageTime instanceof Date 
          ? a.lastMessageTime.getTime() 
          : (typeof a.lastMessageTime === 'number' 
              ? (a.lastMessageTime > 1000000000000 ? a.lastMessageTime : a.lastMessageTime * 1000)
              : new Date(a.lastMessageTime as any).getTime());
        
        const timeB = b.lastMessageTime instanceof Date 
          ? b.lastMessageTime.getTime() 
          : (typeof b.lastMessageTime === 'number' 
              ? (b.lastMessageTime > 1000000000000 ? b.lastMessageTime : b.lastMessageTime * 1000)
              : new Date(b.lastMessageTime as any).getTime());
        
        return timeB - timeA; // Mais recentes primeiro
      } catch (error) {
        return 0; // Em caso de erro, mantém ordem original
      }
    });

    console.log(`[WhatsApp Chats] Retornando ${sortedChats.length} conversas (todas, sem filtro de tempo)`);
    
    return NextResponse.json({ chats: sortedChats }, { status: 200 });
  } catch (error: any) {
    const errorMessage = error instanceof Error ? error.message : "Erro ao buscar conversas";
    const errorBody = error?.body || error?.message || "";

    // Detecta erro de frame desconectado
    const isDetachedFrame = 
      errorMessage.includes("Attempted to use detached Frame") ||
      errorMessage.includes("detached Frame") ||
      errorBody.includes("Attempted to use detached Frame") ||
      errorBody.includes("detached Frame");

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

    // ✅ Detecta erro "WPP is not defined" ou "Invalid WID" ou "sendIq called before startComms"
    const errorString = JSON.stringify(error || {});
    const isWppNotReady = 
      errorMessage.includes("WPP is not defined") ||
      errorMessage.includes("Invalid WID") ||
      errorMessage.includes("sendIq called before startComms") ||
      errorMessage.includes("sendiq called before startComms") ||
      errorBody.includes("WPP is not defined") ||
      errorBody.includes("Invalid WID") ||
      errorBody.includes("sendIq called before startComms") ||
      errorBody.includes("sendiq called before startComms") ||
      errorString.includes("WPP is not defined") ||
      errorString.includes("Invalid WID") ||
      errorString.includes("sendIq called before startComms") ||
      errorString.includes("sendiq called before startComms");

    // Se for erro de WPP não pronto, retorna vazio (200) para não quebrar UI
    if (isWppNotReady) {
      return NextResponse.json(
        {
          chats: [],
          message: "WhatsApp ainda está inicializando. Aguarde alguns segundos...",
        },
        { status: 200 }
      );
    }

    // Se for erro de timeout/conexão com WPPConnect, devolve vazio (200) pra não quebrar UI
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
