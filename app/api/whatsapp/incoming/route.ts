import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wppConnectClient } from "@/lib/wppconnect-client";

function requireWebhookToken(req: Request) {
  const expected = process.env.WEBHOOK_SECRET;
  const token = req.headers.get("x-webhook-token");

  // Se você quiser permitir DEV sem token, descomente:
  // if (process.env.NODE_ENV !== "production") return;

  if (!expected) {
    // Melhor falhar explícito do que “silencioso”
    throw new Error("WEBHOOK_SECRET_NOT_SET");
  }

  if (!token || token !== expected) {
    throw new Error("UNAUTHORIZED");
  }
}

function extractMessageId(msg: any): string {
  if (!msg?.id) return "";
  if (typeof msg.id === "string") return msg.id;
  return msg.id?._serialized || msg.id?.id || String(msg.id);
}

function isFromMe(msg: any): boolean {
  return !!(msg?.fromMe ?? msg?.isFromMe ?? msg?.isFromme);
}

function extractChatId(msg: any): string {
  // Seu WPPConnect já coloca processedMessage.chatId = message.chatId || ...
  const direct = msg?.chatId;
  if (direct) return String(direct);

  // fallback: tenta inferir
  const from = msg?.from;
  const to = msg?.to;
  const fromMe = isFromMe(msg);
  return String(fromMe ? to : from || "");
}

function extractText(msg: any): string {
  // texto comum
  const body = (msg?.body ?? msg?.text ?? "").toString();

  // imagem/video/document podem ter caption
  const caption =
    (msg?.caption ??
      msg?.image?.caption ??
      msg?.video?.caption ??
      msg?.document?.caption ??
      "").toString();

  return (caption || body || "").trim();
}

export async function POST(req: Request) {
  try {
    requireWebhookToken(req);

    const payload = await req.json();

    // ✅ Formato real: { event, session, message }
    const sessionName: string | undefined =
      payload?.sessionName || payload?.session || payload?.instance || undefined;

    const msg = payload?.message ?? payload; // fallback se algum dia vier “flat”

    const chatId = extractChatId(msg);
    const messageId = extractMessageId(msg);
    const fromMe = isFromMe(msg);
    const text = extractText(msg);

    if (!chatId || !messageId) {
      return NextResponse.json(
        {
          ok: false,
          error: "chatId/messageId ausentes",
          debug: {
            hasPayloadMessage: !!payload?.message,
            chatId,
            messageId,
            sessionName,
          },
        },
        { status: 400 }
      );
    }

    // 1) Nunca responder mensagens enviadas por você (evita loop)
    if (fromMe) return NextResponse.json({ ok: true, skipped: "fromMe" });

    // 2) Ignorar mensagens vazias/mídia sem texto (por enquanto)
    if (!text) return NextResponse.json({ ok: true, skipped: "empty" });

    // 3) Checar se IA está habilitada para esse chat
    const settings = await prisma.whatsAppChatSettings.findUnique({
      where: { chatId },
    });
    if (!settings?.aiEnabled) return NextResponse.json({ ok: true, skipped: "ai_off" });

    // 4) Idempotência
    const already = await prisma.whatsAppAiReplyLog.findUnique({
      where: { messageId },
    });
    if (already) return NextResponse.json({ ok: true, skipped: "already_replied" });

    // 5) Gerar resposta via IA
    const { generateAiReply } = await import("@/lib/ai");
    const replyRaw = await generateAiReply({
      chatId,
      userMessage: text,
    });

    const reply =
      (replyRaw || "").trim() ||
      "Entendi. Você pode me passar mais detalhes para eu te ajudar?";

    // 6) Enviar resposta
    // ✅ IMPORTANTE: manda o chatId completo. Seu WPPConnect aceita telnumber com '@'
    await wppConnectClient.sendMessage(chatId, reply, sessionName);

    // 7) Registrar log
    await prisma.whatsAppAiReplyLog.create({
      data: { messageId, chatId, repliedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    if (e?.message === "UNAUTHORIZED") {
      return NextResponse.json({ ok: false, error: "Não autorizado" }, { status: 401 });
    }
    if (e?.message === "WEBHOOK_SECRET_NOT_SET") {
      return NextResponse.json(
        { ok: false, error: "WEBHOOK_SECRET não configurado no ambiente" },
        { status: 500 }
      );
    }

    console.error("incoming error:", e);
    return NextResponse.json({ ok: false, error: "Erro no incoming" }, { status: 500 });
  }
}
