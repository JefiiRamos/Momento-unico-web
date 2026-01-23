import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { getCurrentUserSessionName, getCurrentUserId } from "@/lib/whatsapp-session-helper";
import { bucket } from "@/lib/firebase-admin";
import { prisma } from "@/lib/prisma";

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
    const amount = parseInt(searchParams.get("amount") || "50", 10);

    // ✅ NOVO: cursor de polling (timestamp em ms)
    const afterRaw = searchParams.get("after");
    const after = afterRaw ? Number(afterRaw) : 0; // ms

    if (!chatId) {
      return NextResponse.json({ error: "chatId é obrigatório" }, { status: 400 });
    }

    // ✅ Evita erro de comms
    const conn = await wppConnectClient.getConnectionStatus(sessionName);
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
    }

    // ✅ Normaliza o chatId para garantir formato consistente
    const normalizedChatId = chatId.includes('@') ? chatId : `${chatId}@c.us`;
    
    // Busca histórico com timeout próprio para evitar esperas longas
    let history: any;
    let msgs: any[] = [];
    
    try {
      // ✅ Otimização: busca apenas últimas 24 horas (1 dia) para reduzir carga
      // Se for primeira carga (after = 0), busca 24h. Se for polling, busca apenas novas
      const hoursAgo = after > 0 ? 1 : 24; // Polling: 1h, primeira carga: 24h
      
      // ✅ Usa Promise.race para timeout de 6 segundos (mais rápido que o do cliente)
      history = await Promise.race([
        wppConnectClient.getChatHistory(normalizedChatId, amount, sessionName, hoursAgo),
        new Promise<any>((_, reject) =>
          setTimeout(() => reject(new Error("API_TIMEOUT")), 6_000)
        )
      ]);
      msgs = (history as any)?.messages ?? (history as any)?.data ?? [];
    } catch (error: any) {
      // ✅ Se timeout, retorna vazio em vez de erro para não quebrar o polling
      if (error?.message === "API_TIMEOUT" || error?.message?.includes("Timeout")) {
        console.warn(`[API Messages] Timeout ao buscar histórico para ${normalizedChatId}. Retornando vazio.`);
        return NextResponse.json({ 
          messages: [], 
          cursor: after || Date.now(), 
          message: "Timeout ao buscar mensagens. Tentando novamente..." 
        }, { status: 200 });
      }
      throw error;
    }

    // Se backend retornar status=false, não quebra UI
    if ((history as any)?.status !== true || !Array.isArray(msgs)) {
      const historyMessage = (history as any)?.message || "Erro ao buscar mensagens";
      const rawError = JSON.stringify(history || {});
      if (
        historyMessage.includes("sendIq called before startComms") ||
        rawError.includes("sendIq called before startComms")
      ) {
        return NextResponse.json({ messages: [], cursor: after || Date.now(), message: "WhatsApp ainda iniciando" }, { status: 200 });
      }

      // ✅ Se for timeout, retorna vazio em vez de erro
      if (historyMessage.includes("Timeout") || historyMessage.includes("timeout")) {
        return NextResponse.json({ 
          messages: [], 
          cursor: after || Date.now(), 
          message: "Timeout ao buscar mensagens. Tentando novamente..." 
        }, { status: 200 });
      }

      return NextResponse.json({ messages: [], cursor: after || Date.now(), message: historyMessage }, { status: 200 });
    }

    // ✅ IMPORTANTE: Filtra mensagens que pertencem ao chatId correto
    // O WPPConnect pode retornar mensagens de outros chats, então filtramos aqui
    const messagesForThisChat = msgs.filter((msg: any) => {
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
        // Se não conseguiu inferir e não tem chatId, assume que não pertence
        return false;
      }
      
      return normalizedMsgChatId === normalizedChatId;
    });

    // ✅ Log para debug (apenas em desenvolvimento)
    if (process.env.NODE_ENV === 'development' && messagesForThisChat.length !== msgs.length) {
      console.warn(`⚠️ [API Messages] Filtradas ${msgs.length - messagesForThisChat.length} mensagens que não pertencem ao chat ${normalizedChatId}`);
    }

    // ✅ Normaliza timestamp em ms (WPP costuma vir em segundos)
    const toMs = (m: any) => {
      const t = m?.timestamp ?? m?.t ?? 0;
      return typeof t === "number" ? t * 1000 : 0;
    };

    // Ordena do mais antigo → mais novo (melhor para mesclar no front)
    const sorted = [...messagesForThisChat].sort((a, b) => toMs(a) - toMs(b));

    // ✅ IMPORTANTE: Filtra apenas mensagens novas (depois do cursor)
    // Se after > 0, significa que é polling e só queremos mensagens novas
    // Se after = 0, é primeira carga e retorna todas
    const filtered = after > 0 
      ? sorted.filter((m) => {
          const msgTime = toMs(m);
          // Retorna apenas mensagens que são mais recentes que o cursor
          return msgTime > after;
        })
      : sorted;

    // ✅ Cursor novo: timestamp (ms) da última mensagem que estamos retornando
    // Se não há mensagens novas, mantém o cursor anterior
    const nextCursor =
      filtered.length > 0 
        ? toMs(filtered[filtered.length - 1]) 
        : (after || Date.now());

    // ✅ Log para debug (apenas em desenvolvimento)
    if (process.env.NODE_ENV === 'development' && after > 0) {
      console.log(`[API Messages] Polling para ${normalizedChatId}:`, {
        totalMessages: messagesForThisChat.length,
        newMessages: filtered.length,
        cursor: after,
        nextCursor
      });
    }

    return NextResponse.json(
      { 
        messages: filtered, 
        cursor: nextCursor,
        hasNewMessages: filtered.length > 0 // ✅ Flag para indicar se há mensagens novas
      },
      { status: 200 }
    );
  } catch (error: any) {
    const errMsg = error?.message || "";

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
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao buscar mensagens" },
      { status: 500 }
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
