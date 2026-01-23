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
    
    console.log(`[WhatsApp Chats] Resposta recebida:`, {
      status: chatsResponse.status,
      chatsCount: chatsResponse.chats?.length || 0,
      message: chatsResponse.message,
    });

    // ✅ Valida resposta
    if (!chatsResponse || chatsResponse.status === false) {
      console.warn(`[WhatsApp Chats] Resposta inválida ou status false:`, chatsResponse);
      return NextResponse.json({
        chats: [],
        message: chatsResponse?.message || "Nenhuma conversa encontrada",
      }, { status: 200 });
    }

    // ✅ Garante que chats é um array
    const rawChats = Array.isArray(chatsResponse.chats) ? chatsResponse.chats : [];
    
    if (rawChats.length === 0) {
      console.log(`[WhatsApp Chats] Nenhum chat encontrado para sessão: ${sessionName}`);
      return NextResponse.json({
        chats: [],
        message: "Nenhuma conversa encontrada",
      }, { status: 200 });
    }

    /**
     * ✅ CORREÇÃO PRINCIPAL:
     * NÃO buscar history aqui. O history deve ser buscado apenas quando abrir a conversa
     * (endpoint /api/whatsapp/messages).
     *
     * Aqui só formata a lista com o que o listChats já devolve.
     */
    console.log(`[WhatsApp Chats] Formatando ${rawChats.length} chats...`);
    
    // ✅ Log do primeiro chat para debug
    if (rawChats.length > 0) {
      console.log(`[WhatsApp Chats] Exemplo de chat recebido:`, JSON.stringify(rawChats[0], null, 2).substring(0, 500));
    }
    
    const formattedChats = rawChats
      .filter((chat: any) => {
        // ✅ Filtra chats inválidos
        if (!chat) return false;
        // Garante que tem pelo menos um ID
        const hasId = chat.id || (chat.id && (chat.id._serialized || chat.id.id));
        return hasId;
      })
      .map((chat: any, index: number) => {
        // Extrai o ID do chat
        let chatId = "";
        if (typeof chat.id === "object" && chat.id !== null) {
          chatId = chat.id._serialized || chat.id.id || "";
        } else if (typeof chat.id === "string") {
          chatId = chat.id;
        } else {
          // ✅ Tenta outras propriedades como fallback
          chatId = chat.chatId || chat.contact?.id?._serialized || `chat-${index}`;
        }
        
        // ✅ Valida se conseguiu extrair um ID válido
        if (!chatId || chatId === `chat-${index}`) {
          console.warn(`[WhatsApp Chats] Chat ${index} sem ID válido:`, chat);
        }

      // Extrai o nome do chat
      const chatName =
        chat.contact?.name ||
        chat.contact?.pushname ||
        chat.name ||
        (chat.isGroup && chat.groupMetadata?.subject) ||
        chatId.split("@")[0] ||
        "Desconhecido";

      // Extrai foto de perfil
      const avatar =
        chat.profilePicUrl ||
        chat.contact?.profilePicUrl ||
        (chat.isGroup && chat.groupMetadata?.pic) ||
        undefined;

      // Tenta extrair lastMessage do próprio objeto (sem history)
      let lastMsgObj: any = null;
      let lastMessageString = "";

      if (chat.lastMessage && typeof chat.lastMessage === "object" && chat.lastMessage !== null) {
        lastMsgObj = chat.lastMessage;
      } else if (chat.msgs && Array.isArray(chat.msgs) && chat.msgs.length > 0) {
        // dependendo do backend, msgs pode vir com a última msg no índice 0
        lastMsgObj = chat.msgs[0];
      } else if (typeof chat.lastMessage === "string") {
        lastMessageString = chat.lastMessage;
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

      const lastMessageTime = lastMsgObj?.timestamp
        ? new Date(lastMsgObj.timestamp * 1000)
        : (lastMsgObj?.t || lastMsgObj?.message?.timestamp)
        ? new Date((lastMsgObj.t || lastMsgObj.message.timestamp) * 1000)
        : chat.timestamp
        ? new Date(chat.timestamp * 1000)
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

    console.log(`[WhatsApp Chats] Retornando ${formattedChats.length} chats formatados`);
    return NextResponse.json({ chats: formattedChats }, { status: 200 });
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
