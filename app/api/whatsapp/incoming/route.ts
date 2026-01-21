import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wppConnectClient } from "@/lib/wppconnect-client";

function requireWebhookToken(req: Request) {
  const token = req.headers.get("x-webhook-token");
  if (!token || token !== process.env.WEBHOOK_SECRET) {
    throw new Error("UNAUTHORIZED");
  }
}

function chatIdToTelnumber(chatId: string): string {
  return (chatId || "")
    .replace(/@c\.us|@g\.us|@lid/g, "")
    .replace(/\D/g, "");
}

export async function POST(req: Request) {
  try {
    // ✅ Protege o endpoint
    requireWebhookToken(req);

    const payload = await req.json();

    const chatId: string = payload.chatId; // ex: 5511...@c.us
    const messageId: string = payload.messageId; // id único
    const fromMe: boolean = !!payload.fromMe; // se foi você
    const text: string = payload.text || payload.body || ""; // texto
    const sessionName: string | undefined = payload.sessionName; // opcional (recomendado)

    if (!chatId || !messageId) {
      return NextResponse.json({ ok: false, error: "chatId/messageId ausentes" }, { status: 400 });
    }

    // 1) Nunca responder mensagens enviadas por você (evita loop)
    if (fromMe) return NextResponse.json({ ok: true, skipped: "fromMe" });

    // 2) Ignorar mensagens vazias/mídia (por enquanto)
    if (!text.trim()) return NextResponse.json({ ok: true, skipped: "empty" });

    // 3) Checar se IA está habilitada para esse chat
    const settings = await prisma.whatsAppChatSettings.findUnique({ where: { chatId } });
    if (!settings?.aiEnabled) return NextResponse.json({ ok: true, skipped: "ai_off" });

    // 4) Idempotência: não responder duas vezes a mesma mensagem
    const already = await prisma.whatsAppAiReplyLog.findUnique({ where: { messageId } });
    if (already) return NextResponse.json({ ok: true, skipped: "already_replied" });

    // 5) Gerar resposta via IA (usa sua lib/ai.ts)
    const { generateAiReply } = await import("@/lib/ai");
    const replyRaw = await generateAiReply({
      chatId,
      userMessage: text.trim(),
    });

    const reply = (replyRaw || "").trim() || "Entendi. Pode me passar mais detalhes para eu te ajudar?";

    // 6) Enviar resposta via WPPConnect
    const telnumber = chatIdToTelnumber(chatId);
    if (!telnumber) return NextResponse.json({ ok: true, skipped: "invalid_chatId" });

    await wppConnectClient.sendMessage(telnumber, reply, sessionName);

    // 7) Registrar que já respondeu
    await prisma.whatsAppAiReplyLog.create({
      data: { messageId, chatId, repliedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    if (e?.message === "UNAUTHORIZED") {
      return NextResponse.json({ ok: false, error: "Não autorizado" }, { status: 401 });
    }
    console.error("incoming error:", e);
    return NextResponse.json({ ok: false, error: "Erro no incoming" }, { status: 500 });
  }
}
