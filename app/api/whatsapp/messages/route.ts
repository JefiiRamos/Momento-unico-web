import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { getCurrentUserSessionName, getCurrentUserId } from "@/lib/whatsapp-session-helper";
import { bucket } from "@/lib/firebase-admin";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60; // ✅ Aumenta timeout para 60 segundos para permitir buscar todas as mensagens

export async function GET(req: Request) {
  // ✅ Declara 'after' no escopo da função para estar acessível no catch
  let after = 0;
  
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
    after = afterRaw ? Number(afterRaw) : 0; // ms

    // ✅ Busca apenas mensagens da última 1 hora para otimizar performance
    const hoursAgo = 1;


    if (!chatId) {
      return NextResponse.json({ error: "chatId é obrigatório" }, { status: 400 });
    }

    // ✅ Evita erro de comms
    /* const conn = await wppConnectClient.getConnectionStatus(sessionName);
    if (!conn?.status || conn.connectionState !== "CONNECTED") {
      return NextResponse.json(
        {
          messages: [],
          cursor: after,
          hasNewMessages: false,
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
      // ✅ Busca mensagens da última 1 hora para otimizar performance
      console.log(
        `[API Messages] Buscando mensagens da última ${hoursAgo} hora(s) para ${normalizedChatId}, amount: ${amount}`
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
            cursor: after,
            hasNewMessages: false,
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
        return NextResponse.json(
          { messages: [], cursor: after, hasNewMessages: false, message: "WhatsApp ainda iniciando" },
          { status: 200 }
        );
      }

      return NextResponse.json(
        { messages: [], cursor: after, hasNewMessages: false, message: historyMessage },
        { status: 200 }
      );
    }

    // ✅ Garante que msgs é um array
    if (!Array.isArray(msgs)) {
      console.warn(`[API Messages] Mensagens não é um array:`, typeof msgs);
      return NextResponse.json(
        { messages: [], cursor: after, hasNewMessages: false, message: "Formato de mensagens inválido" },
        { status: 200 }
      );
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

    // ✅ Garante janela real de 1 hora além do hoursAgo=1
    const sinceMs = Date.now() - 60 * 60 * 1000; // Última 1 hora em ms

    // Ordena do mais antigo → mais novo
    const sorted = [...messagesForThisChat].sort((a, b) => toMs(a) - toMs(b));

    // ✅ Filtra mensagens por janela de 1 hora primeiro
    const withinHourWindow = sorted.filter((m) => {
      const msgTime = toMs(m);
      return msgTime >= sinceMs;
    });

    // ✅ Overlap apenas para BUSCA (proteção contra atraso do WPPConnect)
    const overlapMs = 5000;
    const safeAfter = after > 0 ? Math.max(0, after - overlapMs) : 0;

    // 1) Busca com overlap (não retorna ainda)
    const fetched = after > 0
      ? withinHourWindow.filter((m) => toMs(m) > safeAfter)
      : withinHourWindow;

    // 2) Retorno FINAL: somente mensagens realmente novas
    const filtered = after > 0
      ? fetched.filter((m) => toMs(m) > after)
      : fetched;

    console.log(
      `[API Messages] Polling=${after > 0} fetched=${fetched.length} returned=${filtered.length} after=${after} safeAfter=${safeAfter}`
    );


    // ✅ Cursor: timestamp (ms) da última mensagem observada na janela de 1 hora
    // ✅ IMPORTANTE: O cursor deve ser o MAIOR timestamp observado em withinHourWindow
    // ✅ Não depende de filtered (que pode ter overlap), mas sim de todas as mensagens da janela
    // ✅ Isso garante que o cursor sempre avança, mesmo quando mensagens retornadas têm timestamp < after
    // ✅ Garante que o cursor nunca "volta" (sempre >= after)
    const maxSeenTs =
      withinHourWindow.length > 0
        ? toMs(withinHourWindow[withinHourWindow.length - 1]) // ✅ Maior timestamp na janela de 1h
        : after; // Mantém cursor atual se não há mensagens na janela
    
    const nextCursor = Math.max(after, maxSeenTs); // ✅ Garante que cursor nunca retrocede e sempre avança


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

    // ✅ Trata timeout do gateway - NUNCA usa Date.now() como cursor
    // ✅ O cursor deve ser sempre o 'after' atual para não pular mensagens futuras
    // ✅ 'after' está declarado no escopo da função, então está acessível aqui
    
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
        { messages: [], cursor: after, hasNewMessages: false, message: "Timeout ao buscar mensagens. Tente novamente." },
        { status: 200 }
      );
    }

    if (
      errMsg.includes("sendIq called before startComms") ||
      errMsg.includes("Erro ao buscar histórico")
    ) {
      return NextResponse.json(
        { messages: [], cursor: after, hasNewMessages: false, message: "WhatsApp ainda iniciando" },
        { status: 200 }
      );
    }

    console.error("Erro ao buscar mensagens:", error);
    // ✅ Retorna 200 com mensagens vazias ao invés de 500 para não quebrar o frontend
    // ✅ NUNCA usa Date.now() como cursor - sempre mantém o 'after' atual
    return NextResponse.json(
      { messages: [], cursor: after, hasNewMessages: false, message: "Erro ao buscar mensagens. Tente novamente." },
      { status: 200 }
    );
  }
}


export async function POST(req: Request) {
  console.log("[Messages POST] ===== INÍCIO DO POST =====");
  
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      console.log("[Messages POST] Não autenticado");
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    // Obtém o nome da sessão do usuário logado
    const sessionName = await getCurrentUserSessionName();

    if (!sessionName) {
      console.log("[Messages POST] Usuário não encontrado");
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    const body = await req.json();
    const { chatId, phoneNumber, message, type, fileUrl, filename, caption } = body;
    
    console.log("[Messages POST] Body recebido:", { chatId, phoneNumber, message: message?.substring(0, 50), type });

    // Aceita chatId ou phoneNumber (compatibilidade)
    const targetId = chatId || phoneNumber;

    if (!targetId) {
      console.log("[Messages POST] targetId não informado");
      return NextResponse.json({ error: "chatId ou phoneNumber é obrigatório" }, { status: 400 });
    }
    
    console.log("[Messages POST] Enviando para:", targetId, "sessão:", sessionName);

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
      // Envia texto simples
      if (!message) {
        console.log("[Messages POST] Mensagem vazia");
        return NextResponse.json({ error: "message é obrigatório para envio de texto" }, { status: 400 });
      }
      
      console.log("[Messages POST] Enviando texto para:", targetId);
      
      try {
        // ✅ Usa o timeout do wppconnect-client (30s) - sem Promise.race aqui
        result = await wppConnectClient.sendMessage(targetId, message, sessionName);
        console.log("[Messages POST] Resultado do sendMessage:", JSON.stringify(result).substring(0, 500));
      } catch (sendError: any) {
        const errorMsg = sendError?.message || String(sendError);
        console.warn("[Messages POST] Erro ao enviar mensagem:", errorMsg);
        
        // ✅ Trata timeout/504 como sucesso parcial (mensagem pode ter sido enviada)
        if (
          errorMsg.includes("TIMEOUT") ||
          errorMsg.includes("timeout") ||
          errorMsg.includes("504") ||
          errorMsg.includes("502") ||
          errorMsg.includes("AbortError")
        ) {
          console.log("[Messages POST] Timeout detectado, retornando sucesso parcial");
          return NextResponse.json({
            success: true,
            messageId: null,
            message: "Mensagem enviada (aguardando confirmação)",
          });
        }
        
        throw sendError;
      }
    }

    // ✅ Verifica se teve sucesso (status true ou mensagem enviada parcialmente)
    const wasSuccessful = result?.status === true || result?.status !== false;
    
    if (wasSuccessful) {
      const messageId = result?.message || result?.messageId || null;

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

    // ✅ Se status for explicitamente false, verifica a mensagem de erro
    const errorMessage = result?.message || "Erro ao enviar mensagem";
    console.warn("[Messages POST] Resultado com status false:", errorMessage);
    
    // ✅ Se for erro de timeout/gateway, retorna sucesso parcial
    if (
      errorMessage.includes("timeout") ||
      errorMessage.includes("Timeout") ||
      errorMessage.includes("504") ||
      errorMessage.includes("502") ||
      errorMessage.includes("aguardando")
    ) {
      return NextResponse.json({
        success: true,
        messageId: null,
        message: "Mensagem enviada (aguardando confirmação)",
      });
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  } catch (error: any) {
    const errorMsg = error?.message || String(error);
    console.error("Erro ao enviar mensagem:", errorMsg);
    
    // ✅ Trata erros de "message not found" como sucesso (mensagem foi enviada)
    // Isso acontece quando a mensagem é enviada mas o ID não está disponível ainda
    if (
      errorMsg.includes("not found") ||
      errorMsg.includes("não encontrada") ||
      errorMsg.includes("_out")
    ) {
      console.warn("[Messages POST] Erro 'not found' ignorado - mensagem foi enviada");
      return NextResponse.json({
        success: true,
        messageId: null,
        message: "Mensagem enviada",
      });
    }
    
    // ✅ Trata erros de timeout/gateway como sucesso parcial
    if (
      errorMsg.includes("timeout") ||
      errorMsg.includes("Timeout") ||
      errorMsg.includes("TIMEOUT") ||
      errorMsg.includes("504") ||
      errorMsg.includes("502") ||
      errorMsg.includes("503") ||
      errorMsg.includes("AbortError") ||
      errorMsg.includes("network") ||
      errorMsg.includes("fetch failed")
    ) {
      console.warn("[Messages POST] Timeout/erro de rede, assumindo envio parcial");
      return NextResponse.json({
        success: true,
        messageId: null,
        message: "Mensagem enviada (aguardando confirmação)",
      });
    }
    
    return NextResponse.json(
      { error: errorMsg },
      { status: 500 }
    );
  }
}
