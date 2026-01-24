export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { generateAiReply } from "@/lib/ai";
import { getCurrentUserSessionName } from "@/lib/whatsapp-session-helper";

function requireCronToken(req: Request) {
  const token = req.headers.get("x-cron-token");
  if (!token || token !== process.env.CRON_SECRET) {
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

function chatIdToTelnumber(chatId: string): string {
  return (chatId || "")
    .replace(/@c\.us|@g\.us|@lid/g, "")
    .replace(/\D/g, "");
}

function safeReply(text: string): string {
  const trimmed = (text || "").trim();
  if (!trimmed) return "Entendi. Pode me passar mais detalhes para eu te ajudar?";
  // limita tamanho (WhatsApp às vezes falha com textos gigantes)
  return trimmed.length > 1200 ? trimmed.slice(0, 1200) + "…" : trimmed;
}

export async function GET(req: Request) {
  try {
    requireCronToken(req);

    // ✅ sessão do WhatsApp: tenta helper, se falhar usa env
    const sessionName =
      (await getCurrentUserSessionName().catch(() => null)) ||
      process.env.WPPCONNECT_SESSION ||
      "default";

    // checa conexão antes de fazer qualquer coisa
    const conn = await wppConnectClient.getConnectionStatus(sessionName);
    if (!conn?.status || conn.connectionState !== "CONNECTED") {
      return NextResponse.json(
        {
          ok: true,
          processed: 0,
          message: "WhatsApp não está CONNECTED",
          connectionState: conn?.connectionState,
          sessionName,
        },
        { status: 200 }
      );
    }

    // chats com IA ligada
    const enabled = await prisma.whatsAppChatSettings.findMany({
      where: { aiEnabled: true },
      select: { chatId: true },
      take: 50,
    });

    let processed = 0;
    let skipped = 0;

    for (const { chatId } of enabled) {
      try {
        // pega histórico recente (por chat)
        const history = await wppConnectClient.getChatHistory(chatId, 20, sessionName);

        const msgs = (history as any)?.messages ?? (history as any)?.data ?? [];
        if (!Array.isArray(msgs) || msgs.length === 0) {
          skipped += 1;
          continue;
        }

        // última mensagem recebida (não enviada por você), e que tenha texto
        const lastInbound = [...msgs].reverse().find((m: any) => {
          const body = (m?.body ?? "").toString().trim();
          const type = (m?.type ?? "").toString();
          if (isFromMe(m)) return false;
          if (!body) return false;
          // foco em texto por enquanto
          return type === "chat" || type === "text" || type === "" || !type;
        });

        if (!lastInbound) {
          skipped += 1;
          continue;
        }

        const messageId = extractMessageId(lastInbound);
        if (!messageId) {
          skipped += 1;
          continue;
        }

        // idempotência: não responder duas vezes a mesma msg
        const already = await prisma.whatsAppAiReplyLog.findUnique({ where: { messageId } });
        if (already) {
          skipped += 1;
          continue;
        }

        const userMessage = (lastInbound.body || "").toString().trim();

        // ✅ Monta histórico para a IA ter contexto
        let messageHistory: Array<{ role: "user" | "assistant"; content: string; timestamp?: number }> = [];
        for (const msg of msgs) {
          const msgText = (msg?.body || msg?.text || msg?.content || msg?.caption || "").toString().trim();
          const msgTimestamp = msg?.timestamp || msg?.t || 0;
          const msgIsFromMe = isFromMe(msg);
          
          if (msgText && msgTimestamp) {
            messageHistory.push({
              role: msgIsFromMe ? "assistant" : "user",
              content: msgText,
              timestamp: typeof msgTimestamp === "number" ? msgTimestamp * 1000 : msgTimestamp,
            });
          }
        }
        // Ordena por timestamp
        messageHistory.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

        // gera resposta com OpenAI (passando histórico)
        const replyRaw = await generateAiReply({ chatId, userMessage, messageHistory });
        const reply = safeReply(replyRaw);

        // envia resposta via WPPConnect
        const telnumber = chatIdToTelnumber(chatId);
        if (!telnumber) {
          skipped += 1;
          continue;
        }

        await wppConnectClient.sendMessage(telnumber, reply, sessionName);

        // salva log
        await prisma.whatsAppAiReplyLog.create({
          data: { messageId, chatId, repliedAt: new Date() },
        });

        processed += 1;
      } catch (err: any) {
        // ✅ se falhar em um chat, não derruba o poll inteiro
        skipped += 1;

        const msg = err?.message || "";
        // não spammar logs de problemas comuns do WPPConnect
        const isCommon =
          msg.includes("sendIq called before startComms") ||
          msg.includes("Connect Timeout Error") ||
          msg.includes("UND_ERR_CONNECT_TIMEOUT") ||
          msg.includes("fetch failed");

        if (!isCommon) {
          console.error("[ai-poll] erro no chat", chatId, err);
        }
      }
    }

    return NextResponse.json(
      { ok: true, processed, skipped, sessionName },
      { status: 200 }
    );
  } catch (e: any) {
    if (e?.message === "UNAUTHORIZED") {
      return NextResponse.json({ ok: false, error: "Não autorizado" }, { status: 401 });
    }
    console.error("ai-poll error:", e);
    return NextResponse.json({ ok: false, error: "Erro no ai-poll" }, { status: 500 });
  }
}
