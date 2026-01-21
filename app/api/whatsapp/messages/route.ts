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

    // Busca histórico
    const history = await wppConnectClient.getChatHistory(chatId, amount, sessionName);
    const msgs = (history as any)?.messages ?? (history as any)?.data ?? [];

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

      return NextResponse.json({ messages: [], cursor: after || Date.now(), message: historyMessage }, { status: 200 });
    }

    // ✅ Normaliza timestamp em ms (WPP costuma vir em segundos)
    const toMs = (m: any) => {
      const t = m?.timestamp ?? m?.t ?? 0;
      return typeof t === "number" ? t * 1000 : 0;
    };

    // Ordena do mais antigo → mais novo (melhor para mesclar no front)
    const sorted = [...msgs].sort((a, b) => toMs(a) - toMs(b));

    // ✅ Filtra só o que veio depois do cursor
    const filtered = after > 0 ? sorted.filter((m) => toMs(m) > after) : sorted;

    // ✅ Cursor novo: timestamp (ms) da última mensagem que estamos retornando
    const nextCursor =
      filtered.length > 0 ? toMs(filtered[filtered.length - 1]) : (after || Date.now());

    return NextResponse.json(
      { messages: filtered, cursor: nextCursor },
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
        // Se já é uma URL HTTP, faz download e upload para Firebase Storage
        try {
          const response = await fetch(fileUrl);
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
          await gcsFile.save(buffer, {
            contentType,
            public: true,
            resumable: false,
          });

          const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
          imagePath = publicUrl;
          uploadedImageUrl = publicUrl;
          finalFileUrl = publicUrl;
          finalMimeType = contentType;
        } catch (uploadError) {
          console.error("Erro ao fazer upload da imagem HTTP para Firebase:", uploadError);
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
        return NextResponse.json({ error: "message é obrigatório para envio de texto" }, { status: 400 });
      }
      result = await wppConnectClient.sendMessage(targetId, message, sessionName);
    }

    if (result?.status) {
      const messageId = result.message;

      const isMessageNotFoundError =
        typeof messageId === "string" &&
        (messageId.includes("not found") || messageId.includes("não encontrada"));

      // Salva no banco se tiver arquivo/imagem
      const userId = await getCurrentUserId();
      const fileUrlToSave = finalFileUrl || uploadedFileUrl || uploadedImageUrl;

      if (userId && fileUrlToSave && (type === "file" || type === "image")) {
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

          await prisma.chatFile.create({
            data: {
              userId,
              chatId: targetId,
              messageId: messageIdToSave,
              fileUrl: fileUrlToSave,
              filename: finalFilename,
              mimeType: mimeTypeToSave,
              fileSize: null,
            },
          });
        } catch (dbError) {
          console.error("❌ Erro ao salvar arquivo no banco:", dbError);
        }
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
