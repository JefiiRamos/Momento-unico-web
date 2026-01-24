import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { getCurrentUserSessionName } from "@/lib/whatsapp-session-helper";
import { generateAiReply } from "@/lib/ai";

/**
 * Endpoint para processar mensagens recebidas e gerar resposta da IA
 * Chamado pelo frontend quando detecta novas mensagens recebidas
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { chatId, messageId, messageText } = body;

    if (!chatId || !messageId || !messageText) {
      return NextResponse.json(
        { error: "chatId, messageId e messageText são obrigatórios" },
        { status: 400 }
      );
    }

    const sessionName = await getCurrentUserSessionName();
    if (!sessionName) {
      return NextResponse.json({ error: "Sessão não encontrada" }, { status: 404 });
    }

    // Normaliza chatId (preserva @c.us, @g.us, @lid, etc.)
    const normalizedChatId = chatId.includes('@') ? chatId : `${chatId}@c.us`;

    console.log(`🤖 [PROCESS-AI] Processando mensagem ${messageId} do chat ${normalizedChatId}`);

    // 1) Verifica se IA está habilitada para esse chat
    let settings = await prisma.whatsAppChatSettings.findUnique({
      where: { chatId: normalizedChatId },
    });

    // Se não encontrou, tenta variações
    if (!settings) {
      const variants = [];
      if (normalizedChatId.includes('@')) {
        const baseNumber = normalizedChatId.split('@')[0];
        variants.push(`${baseNumber}@c.us`, `${baseNumber}@g.us`, `${baseNumber}@lid`, `${baseNumber}@Lid`);
      }
      
      for (const variant of variants) {
        if (variant !== normalizedChatId) {
          const found = await prisma.whatsAppChatSettings.findUnique({
            where: { chatId: variant },
          });
          if (found) {
            settings = found;
            // Atualiza para formato normalizado
            await prisma.whatsAppChatSettings.update({
              where: { chatId: variant },
              data: { chatId: normalizedChatId },
            }).catch(() => {});
            break;
          }
        }
      }
    }

    if (!settings || !settings.aiEnabled) {
      console.log(`⚠️ [PROCESS-AI] IA não habilitada para ${normalizedChatId}`);
      return NextResponse.json({ ok: true, skipped: "ai_not_enabled" });
    }

    // 2) Verifica idempotência e cria lock atomically
    // Usa create com skipDuplicates para evitar race conditions
    let isNewMessage = false;
    try {
      await prisma.whatsAppAiReplyLog.create({
        data: { 
          messageId, 
          chatId: normalizedChatId, 
          repliedAt: new Date(),
          // Usa um campo temporário para marcar como "em processamento"
        },
      });
      isNewMessage = true;
      console.log(`✅ [PROCESS-AI] Lock criado para mensagem ${messageId} (primeira vez)`);
    } catch (error: any) {
      // Se já existe (P2002 = unique constraint violation), pula
      if (error.code === 'P2002') {
        console.log(`⏭️ [PROCESS-AI] Mensagem ${messageId} já está sendo processada ou já foi respondida`);
        return NextResponse.json({ ok: true, skipped: "already_replied" });
      }
      // Outro erro - loga e continua (mas não processa)
      console.error(`❌ [PROCESS-AI] Erro ao criar lock:`, error);
      return NextResponse.json({ ok: false, error: "Erro ao verificar idempotência" }, { status: 500 });
    }

    if (!isNewMessage) {
      return NextResponse.json({ ok: true, skipped: "already_replied" });
    }

    // 3) Busca histórico recente para contexto
    let messageHistory: Array<{ role: "user" | "assistant"; content: string; timestamp?: number }> = [];
    try {
      const history = await Promise.race([
        wppConnectClient.getChatHistory(normalizedChatId, 20, sessionName, 1),
        new Promise<any>((_, reject) =>
          setTimeout(() => reject(new Error("HISTORY_TIMEOUT")), 5000)
        ),
      ]);
      const msgs = (history as any)?.messages ?? (history as any)?.data ?? [];
      
      if (Array.isArray(msgs) && msgs.length > 0) {
        const recentMsgs = msgs.slice(-15);
        for (const msg of recentMsgs) {
          const msgText = (msg?.body || msg?.text || msg?.content || msg?.caption || "").toString().trim();
          const msgTimestamp = msg?.timestamp || msg?.t || 0;
          const isFromMe = msg?.fromMe || msg?.isFromMe || false;
          
          if (msgText && msgTimestamp) {
            messageHistory.push({
              role: isFromMe ? "assistant" : "user",
              content: msgText,
              timestamp: typeof msgTimestamp === "number" ? msgTimestamp * 1000 : msgTimestamp,
            });
          }
        }
      }
    } catch (error: any) {
      console.warn("⚠️ [PROCESS-AI] Erro ao buscar histórico (continuando sem contexto):", error.message);
    }

    // 4) Gera resposta da IA
    const startTime = Date.now();
    let replyRaw: string;
    try {
      replyRaw = await Promise.race([
        generateAiReply({
          chatId: normalizedChatId,
          userMessage: messageText,
          messageHistory,
        }),
        new Promise<string>((_, reject) =>
          setTimeout(() => reject(new Error("TIMEOUT")), 10000)
        ),
      ]);
    } catch (error: any) {
      console.warn("⚠️ [PROCESS-AI] IA timeout ou erro, usando resposta padrão:", error.message);
      // ✅ Usa a mensagem de boas-vindas correta (fotografia de parto)
      const hour = new Date().getHours();
      let greeting = "Olá";
      if (hour >= 5 && hour < 12) greeting = "Bom dia";
      else if (hour >= 12 && hour < 18) greeting = "Boa tarde";
      else greeting = "Boa noite";
      replyRaw = `${greeting}! Seja bem-vinda ao Momento Único 📸✨

Eu trabalho com fotografia de parto.
Qual a data prevista (DPP) do seu parto e em qual hospital/maternidade vai ser?

Você tem interesse em registrar o parto? Se quiser, já posso deixar um pré-agendamento e te explico como funciona.`;
    }

    // ✅ Fallback com mensagem de boas-vindas correta (fotografia de parto)
    const hour = new Date().getHours();
    let fallbackGreeting = "Olá";
    if (hour >= 5 && hour < 12) fallbackGreeting = "Bom dia";
    else if (hour >= 12 && hour < 18) fallbackGreeting = "Boa tarde";
    else fallbackGreeting = "Boa noite";
    const fallbackMessage = `${fallbackGreeting}! Seja bem-vinda ao Momento Único 📸✨

Eu trabalho com fotografia de parto.
Qual a data prevista (DPP) do seu parto e em qual hospital/maternidade vai ser?

Você tem interesse em registrar o parto? Se quiser, já posso deixar um pré-agendamento e te explico como funciona.`;
    
    const reply = (replyRaw || "").trim() || fallbackMessage;

    const aiResponseTime = Date.now() - startTime;
    console.log(`⏱️ [PROCESS-AI] Tempo de resposta da IA: ${aiResponseTime}ms`);

    // 5) Envia resposta
    const chatIdToSend = normalizedChatId;
    console.log(`📤 [PROCESS-AI] Enviando resposta para ${chatIdToSend}: "${reply.substring(0, 50)}..."`);
    
    try {
      await Promise.race([
        wppConnectClient.sendMessage(chatIdToSend, reply, sessionName),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("SEND_TIMEOUT")), 8000)
        ),
      ]);
      console.log(`✅ [PROCESS-AI] Resposta enviada com sucesso para ${chatIdToSend}!`);
    } catch (sendError: any) {
      console.error(`❌ [PROCESS-AI] Erro ao enviar mensagem:`, sendError.message);
      return NextResponse.json(
        { ok: false, error: "Erro ao enviar resposta" },
        { status: 500 }
      );
    }

    // 6) Atualiza log com timestamp de resposta enviada
    // (O log já foi criado no início para idempotência)
    await prisma.whatsAppAiReplyLog.update({
      where: { messageId },
      data: { repliedAt: new Date() },
    }).catch((err) => {
      console.error("❌ [PROCESS-AI] Erro ao atualizar log (não crítico):", err);
    });

    return NextResponse.json({ ok: true, processed: true });
  } catch (error: any) {
    console.error("❌ [PROCESS-AI] Erro:", error);
    return NextResponse.json(
      { ok: false, error: error.message || "Erro ao processar IA" },
      { status: 500 }
    );
  }
}
