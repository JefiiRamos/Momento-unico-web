import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { getCurrentUserSessionName, getCurrentUserId } from "@/lib/whatsapp-session-helper";
import { bucket } from "@/lib/firebase-admin";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60; // ✅ Aumenta timeout para 60 segundos para permitir buscar todas as mensagens

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    const sessionName = await getCurrentUserSessionName();
    if (!sessionName) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");
    // ✅ Aumenta quantidade padrão para buscar mais mensagens
    const amount = parseInt(searchParams.get("amount") || "80", 10);


    // ✅ NOVO: cursor de polling (timestamp em ms)
    const afterRaw = searchParams.get("after");
    const after = afterRaw ? Number(afterRaw) : 0; // ms

    // ✅ Remove filtro de minutos - busca todas as mensagens
    // const minutes = parseInt(searchParams.get("minutes") || "60", 10);
    // const hoursAgo = Math.max(1, Math.ceil(minutes / 60));
    const hoursAgo = 999999; // Valor alto para não aplicar filtro de tempo


    if (!chatId) {
      return NextResponse.json({ error: "chatId é obrigatório" }, { status: 400 });
    }

    // ✅ Evita erro de comms
    /* const conn = await wppConnectClient.getConnectionStatus(sessionName);
    if (!conn?.status || conn.connectionState !== "CONNECTED") {
      return NextResponse.json(
        {
          messages: [],
          cursor: after || Date.now(),
          connectionState: conn?.connectionState || "UNKNOWN",
          message: conn?.message || "WhatsApp ainda não está conectado",
        },
        { status: 200 }
      );
    } */

    // ✅ Normaliza o chatId para garantir formato consistente
    const normalizedChatId = chatId; // já vem @c.us/@g.us/@lid do frontend

    
    console.log(`[API Messages] ===== INÍCIO DA REQUISIÇÃO =====`);
    console.log(`[API Messages] Parâmetros recebidos:`, {
      chatId,
      normalizedChatId,
      amount,
      after,
      sessionName,
    });
    
    // ✅ Busca histórico - usa exatamente o que o WPPConnect retorna
    // O WPPConnect retorna { status: true/false, messages: [...] } onde messages são objetos serializados com _serializeMessageObj
    let history: any;
    let msgs: any[] = [];
    
    try {
      // ✅ Busca TODAS as mensagens sem filtro de horário
      console.log(
        `[API Messages] Buscando TODAS as mensagens (sem filtro de tempo) para ${normalizedChatId}, amount: ${amount}`
      );
      
      const historyStartTime = Date.now();
      history = await wppConnectClient.getChatHistory(
        normalizedChatId,
        amount,
        sessionName,
        hoursAgo
      );
      const historyDuration = Date.now() - historyStartTime;
      
      console.log(`[API Messages] WPPConnect respondeu em ${historyDuration}ms`);
      
      
      // ✅ WPPConnect retorna { status: true, messages: [...] } ou { status: false, message: "..." }
      msgs = (history as any)?.messages ?? (history as any)?.data ?? [];
      
      console.log(`[API Messages] WPPConnect retornou: status=${(history as any)?.status}, messagesCount=${msgs.length}`);
      
      if (msgs.length > 0 && process.env.NODE_ENV === 'development') {
        console.log(`[API Messages] Exemplo de mensagem (primeira):`, {
          id: msgs[0]?.id,
          type: msgs[0]?.type,
          from: msgs[0]?.from,
          to: msgs[0]?.to,
          chatId: msgs[0]?.chatId,
          fromMe: msgs[0]?.fromMe,
          timestamp: msgs[0]?.timestamp,
          content: msgs[0]?.content?.substring(0, 50),
          isMedia: msgs[0]?.isMedia,
          sender: msgs[0]?.sender,
        });
      }
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      
      // ✅ Trata timeout/erro de gateway como erro recuperável
      if (
        errorMessage.includes('504') ||
        errorMessage.includes('Gateway Time-out') ||
        errorMessage.includes('Gateway Timeout') ||
        errorMessage.includes('502') ||
        errorMessage.includes('503') ||
        errorMessage.includes('HTTP error! status: 504') ||
        errorMessage.includes('HTTP error! status: 502') ||
        errorMessage.includes('HTTP error! status: 503')
      ) {
        console.warn(`[API Messages] Timeout do gateway ao buscar mensagens para ${normalizedChatId}. Retornando vazio.`);
        return NextResponse.json(
          {
            messages: [],
            cursor: after || Date.now(),
            message: "Timeout ao buscar mensagens. Tente novamente em alguns segundos.",
          },
          { status: 200 }
        );
      }
      
      console.error(`[API Messages] Erro ao buscar histórico para ${normalizedChatId}:`, error);
      throw error;
    }

    // Se backend retornar status=false, não quebra UI
    if ((history as any)?.status !== true) {
      const historyMessage = (history as any)?.message || "Erro ao buscar mensagens";
      const rawError = JSON.stringify(history || {});
      if (
        historyMessage.includes("sendIq called before startComms") ||
        rawError.includes("sendIq called before startComms")
      ) {
        return NextResponse.json({ messages: [], cursor: after || Date.now(), message: "WhatsApp ainda iniciando" }, { status: 200 });
      }

      return NextResponse.json({ messages: [], cursor: after || Date.now(), message: historyMessage }, { status: 200 });
    }

    // ✅ Garante que msgs é um array
    if (!Array.isArray(msgs)) {
      console.warn(`[API Messages] Mensagens não é um array:`, typeof msgs);
      return NextResponse.json({ messages: [], cursor: after || Date.now(), message: "Formato de mensagens inválido" }, { status: 200 });
    }

    // ✅ Filtra mensagens que pertencem ao chatId correto
    // WPPConnect já retorna mensagens filtradas pelo chatId, mas fazemos validação adicional
    const messagesForThisChat = msgs.filter((msg: any) => {
      if (!msg) return false;
      
      // ✅ WPPConnect _serializeMessageObj retorna:
      // - chatId: obj.id.remote ou obj.chatId._serialized (string)
      // - from: obj.from._serialized (string)
      // - to: obj.to._serialized (string)
      // - fromMe: boolean
      
      // Tenta extrair chatId da mensagem
      let msgChatId = msg.chatId;
      
      // Se não tem chatId explícito, infere de from/to baseado em fromMe
      if (!msgChatId || typeof msgChatId !== 'string') {
        if (msg.fromMe) {
          // Mensagem enviada: chatId é o destinatário (to)
          msgChatId = msg.to;
        } else {
          // Mensagem recebida: chatId é o remetente (from)
          msgChatId = msg.from;
        }
      }
      
      // Normaliza para comparação
      const msgChatIdStr = typeof msgChatId === 'string' ? msgChatId : String(msgChatId || '');
      const normalizedMsgChatId = msgChatIdStr.includes('@') 
        ? msgChatIdStr 
        : `${msgChatIdStr}@c.us`;
      
      // Compara com o chatId solicitado
      return normalizedMsgChatId === normalizedChatId;
    });

    console.log(`[API Messages] Total recebido: ${msgs.length}, Filtradas para ${normalizedChatId}: ${messagesForThisChat.length}`);
    
    if (process.env.NODE_ENV === 'development' && messagesForThisChat.length === 0 && msgs.length > 0) {
      console.warn(`⚠️ [API Messages] Nenhuma mensagem passou no filtro. Primeira mensagem:`, {
        chatId: msgs[0]?.chatId,
        from: msgs[0]?.from,
        to: msgs[0]?.to,
        fromMe: msgs[0]?.fromMe,
        normalizedChatId
      });
    }

    // ✅ Normaliza timestamp em ms (WPPConnect _serializeMessageObj retorna timestamp em segundos)
    const toMs = (m: any) => {
      const t = m?.timestamp ?? m?.t ?? 0;
      // WPPConnect _serializeMessageObj sempre retorna timestamp em segundos (do campo 't')
      return typeof t === "number" ? t * 1000 : 0;
    };

    // Ordena do mais antigo → mais novo
    const sorted = [...messagesForThisChat].sort((a, b) => toMs(a) - toMs(b));

    // ✅ Filtra apenas mensagens novas (depois do cursor) se for polling
    // Se não for polling (after = 0), retorna apenas as últimas 5 mensagens
    let filtered: any[];
    if (after > 0) {
      // Polling: apenas mensagens novas após o cursor
      filtered = sorted.filter((m) => {
        const msgTime = toMs(m);
        return msgTime > after;
      });
      console.log(`[API Messages] Polling: ${filtered.length} mensagens novas após cursor ${after}`);
    } else {
      // Primeira carga: retorna apenas as últimas 5 mensagens (mais recentes)
      filtered = sorted.slice(-5);
      console.log(`[API Messages] Primeira carga: retornando as últimas ${filtered.length} mensagens (de ${sorted.length} total)`);
    }


    // ✅ Cursor: timestamp (ms) da última mensagem
    // ✅ Se não veio nada novo, NÃO avance o cursor para Date.now().
    
    // Mantém o cursor atual (after). Só avança quando realmente há mensagem nova.
    const nextCursor =
    filtered.length > 0
      ? toMs(filtered[filtered.length - 1])
      : after;


    console.log(`[API Messages] ===== FIM DA REQUISIÇÃO =====`);
    console.log(`[API Messages] Retornando ${filtered.length} mensagens, cursor: ${nextCursor}`);

    // ✅ Retorna mensagens EXATAMENTE como o WPPConnect fornece (formato _serializeMessageObj)
    // O frontend processa esse formato
    const response = NextResponse.json(
      { 
        messages: filtered, 
        cursor: nextCursor,
        hasNewMessages: filtered.length > 0
      },
      { status: 200 }
    );
    
    console.log(`[API Messages] Response criado, status: 200, messagesCount: ${filtered.length}`);
    return response;
  } catch (error: any) {
    const errMsg = error?.message || "";

    // ✅ Trata timeout do gateway
    if (
      errMsg.includes("504") ||
      errMsg.includes("Gateway Time-out") ||
      errMsg.includes("Gateway Timeout") ||
      errMsg.includes("502") ||
      errMsg.includes("503") ||
      errMsg.includes("HTTP error! status: 504") ||
      errMsg.includes("HTTP error! status: 502") ||
      errMsg.includes("HTTP error! status: 503")
    ) {
      return NextResponse.json(
        { messages: [], cursor: Date.now(), message: "Timeout ao buscar mensagens. Tente novamente." },
        { status: 200 }
      );
    }

    if (
      errMsg.includes("sendIq called before startComms") ||
      errMsg.includes("Erro ao buscar histórico")
    ) {
      return NextResponse.json(
        { messages: [], cursor: Date.now(), message: "WhatsApp ainda iniciando" },
        { status: 200 }
      );
    }

    console.error("Erro ao buscar mensagens:", error);
    // ✅ Retorna 200 com mensagens vazias ao invés de 500 para não quebrar o frontend
    return NextResponse.json(
      { messages: [], cursor: Date.now(), message: "Erro ao buscar mensagens. Tente novamente." },
      { status: 200 }
    );
  }
}


export async function POST(req: Request) {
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

    const body = await req.json();
    const { chatId, phoneNumber, message, type, fileUrl, filename, caption } = body;

    // Aceita chatId ou phoneNumber (compatibilidade)
    const targetId = chatId || phoneNumber;

    if (!targetId) {
      return NextResponse.json({ error: "chatId ou phoneNumber é obrigatório" }, { status: 400 });
    }

    let result: any;
    let uploadedImageUrl: string | undefined;
    let uploadedFileUrl: string | undefined;
    let finalFileUrl: string | undefined; // URL final do arquivo (Firebase ou original)
    let finalMimeType: string | undefined; // MIME type final

    // Envia baseado no tipo de mensagem
    if (type === "image" && fileUrl) {
      // Envia imagem
      let imagePath = fileUrl;

      // Se fileUrl é um data URL (base64), faz upload para Firebase Storage
      if (fileUrl.startsWith("data:image/")) {
        try {
          const matches = fileUrl.match(/^data:image\/(\w+);base64,(.+)$/);
          if (!matches) {
            return NextResponse.json({ error: "Formato de data URL inválido" }, { status: 400 });
          }

          const mimeType = matches[1]; // jpeg, png, etc.
          const base64Data = matches[2];
          const buffer = Buffer.from(base64Data, "base64");

          const ext = mimeType === "jpeg" ? "jpg" : mimeType;
          const storagePath = `whatsapp-images/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

          const gcsFile = bucket.file(storagePath);
          await gcsFile.save(buffer, {
            contentType: `image/${mimeType}`,
            public: true,
            resumable: false,
          });

          const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
          imagePath = publicUrl;
          uploadedImageUrl = publicUrl;
          finalFileUrl = publicUrl;
          finalMimeType = `image/${mimeType}`;
        } catch (uploadError) {
          console.error("Erro ao fazer upload da imagem para Firebase:", uploadError);
          return NextResponse.json({ error: "Erro ao processar imagem" }, { status: 500 });
        }
      } else if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
        // Se já é uma URL HTTP, faz download e upload para Firebase Storage (com timeout)
        try {
          const response = await Promise.race([
            fetch(fileUrl),
            new Promise<Response>((_, reject) =>
              setTimeout(() => reject(new Error("FETCH_TIMEOUT")), 10000)
            ),
          ]);
          
          if (!response.ok) {
            throw new Error(`Erro ao fazer download: ${response.statusText}`);
          }

          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);

          const contentType = response.headers.get("content-type") || "image/jpeg";
          const ext =
            filename?.split(".").pop() ||
            (contentType.includes("jpeg") ? "jpg" : contentType.split("/")[1] || "jpg");

          const storagePath = `whatsapp-images/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

          const gcsFile = bucket.file(storagePath);
          await Promise.race([
            gcsFile.save(buffer, {
              contentType,
              public: true,
              resumable: false,
            }),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error("UPLOAD_TIMEOUT")), 10000)
            ),
          ]);

          const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
          imagePath = publicUrl;
          uploadedImageUrl = publicUrl;
          finalFileUrl = publicUrl;
          finalMimeType = contentType;
        } catch (uploadError: any) {
          console.error("Erro ao fazer upload da imagem HTTP para Firebase:", uploadError);
          // Se timeout, usa URL original
          if (uploadError.message?.includes("TIMEOUT")) {
            console.warn("Timeout no upload, usando URL original");
          }
          finalFileUrl = fileUrl;
          finalMimeType = "image/jpeg";
        }
      } else {
        finalFileUrl = fileUrl;
        finalMimeType = "image/jpeg";
      }

      result = await wppConnectClient.sendImage(
        targetId,
        imagePath,
        filename || "imagem.jpg",
        caption || message || "",
        sessionName
      );
    } else if (type === "file" && fileUrl) {
      // Envia arquivo/documento
      let filePath = fileUrl;

      // Se fileUrl é um data URL, faz upload para Firebase Storage
      if (fileUrl.startsWith("data:")) {
        try {
          const matches = fileUrl.match(/^data:([^;]+);base64,(.+)$/);
          if (!matches) {
            return NextResponse.json({ error: "Formato de data URL inválido" }, { status: 400 });
          }

          const mimeType = matches[1];
          const base64Data = matches[2];
          const buffer = Buffer.from(base64Data, "base64");

          const ext = filename?.split(".").pop() || "bin";
          const storagePath = `whatsapp-files/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

          const gcsFile = bucket.file(storagePath);
          await gcsFile.save(buffer, {
            contentType: mimeType,
            public: true,
            resumable: false,
          });

          const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
          filePath = publicUrl;
          uploadedFileUrl = publicUrl;
          finalFileUrl = publicUrl;
          finalMimeType = mimeType;
        } catch (uploadError) {
          console.error("Erro ao fazer upload do arquivo para Firebase:", uploadError);
          return NextResponse.json({ error: "Erro ao processar arquivo" }, { status: 500 });
        }
      } else if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
        try {
          const response = await fetch(fileUrl);
          if (!response.ok) {
            throw new Error(`Erro ao fazer download: ${response.statusText}`);
          }

          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);

          const contentType = response.headers.get("content-type") || "application/octet-stream";
          const ext = filename?.split(".").pop() || "bin";

          const storagePath = `whatsapp-files/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

          const gcsFile = bucket.file(storagePath);
          await gcsFile.save(buffer, {
            contentType,
            public: true,
            resumable: false,
          });

          const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
          filePath = publicUrl;
          uploadedFileUrl = publicUrl;
          finalFileUrl = publicUrl;
          finalMimeType = contentType;
        } catch (uploadError) {
          console.error("Erro ao fazer upload do arquivo HTTP para Firebase:", uploadError);
          finalFileUrl = fileUrl;
          const ext = filename?.split(".").pop()?.toLowerCase();
          if (ext === "pdf") finalMimeType = "application/pdf";
          else if (ext === "doc" || ext === "docx") finalMimeType = "application/msword";
          else finalMimeType = "application/octet-stream";
        }
      } else {
        finalFileUrl = fileUrl;
        const ext = filename?.split(".").pop()?.toLowerCase();
        if (ext === "pdf") finalMimeType = "application/pdf";
        else finalMimeType = "application/octet-stream";
      }

      result = await wppConnectClient.sendFile(
        targetId,
        filePath,
        filename || "documento.pdf",
        caption || message || "",
        sessionName
      );
    } else {
      // Envia texto simples (com timeout)
      if (!message) {
        return NextResponse.json({ error: "message é obrigatório para envio de texto" }, { status: 400 });
      }
      
      try {
        result = await Promise.race([
          wppConnectClient.sendMessage(targetId, message, sessionName),
          new Promise<any>((_, reject) =>
            setTimeout(() => reject(new Error("SEND_TIMEOUT")), 15000)
          ),
        ]);
      } catch (sendError: any) {
        if (sendError.message === "SEND_TIMEOUT") {
          return NextResponse.json(
            { error: "Timeout ao enviar mensagem. Tente novamente." },
            { status: 504 }
          );
        }
        throw sendError;
      }
      
    }

    if (result?.status) {
      const messageId = result.message;

      const isMessageNotFoundError =
        typeof messageId === "string" &&
        (messageId.includes("not found") || messageId.includes("não encontrada"));

      // Salva no banco se tiver arquivo/imagem (em background para não bloquear resposta)
      const userId = await getCurrentUserId();
      const fileUrlToSave = finalFileUrl || uploadedFileUrl || uploadedImageUrl;

      if (userId && fileUrlToSave && (type === "file" || type === "image")) {
        // Processa salvamento em background (não bloqueia resposta)
        (async () => {
          try {
            const finalFilename = filename || (type === "image" ? "imagem.jpg" : "arquivo");
            const mimeTypeToSave =
              finalMimeType ||
              (type === "image"
                ? "image/jpeg"
                : filename?.endsWith(".pdf")
                ? "application/pdf"
                : "application/octet-stream");

            const messageIdToSave = isMessageNotFoundError || typeof messageId !== "string" ? null : messageId;

            await Promise.race([
              prisma.chatFile.create({
                data: {
                  userId,
                  chatId: targetId,
                  messageId: messageIdToSave,
                  fileUrl: fileUrlToSave,
                  filename: finalFilename,
                  mimeType: mimeTypeToSave,
                  fileSize: null,
                },
              }),
              new Promise((_, reject) =>
                setTimeout(() => reject(new Error("DB_TIMEOUT")), 3000)
              ),
            ]);
          } catch (dbError) {
            console.error("❌ Erro ao salvar arquivo no banco:", dbError);
            // Não bloqueia a resposta mesmo se falhar
          }
        })();
      }

      if (isMessageNotFoundError) {
        return NextResponse.json({
          success: true,
          messageId: null,
          imageUrl: uploadedImageUrl,
          fileUrl: uploadedFileUrl,
        });
      }

      return NextResponse.json({
        success: true,
        messageId,
        imageUrl: uploadedImageUrl,
        fileUrl: uploadedFileUrl,
      });
    }

    return NextResponse.json(
      { error: result?.message || "Erro ao enviar mensagem" },
      { status: 500 }
    );
  } catch (error) {
    console.error("Erro ao enviar mensagem:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao enviar mensagem" },
      { status: 500 }
    );
  }
}
