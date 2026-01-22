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

  if (!token) {
    console.error("❌ Token não recebido no header x-webhook-token");
    console.error("📋 Headers recebidos:", Array.from(req.headers.keys()));
    throw new Error("UNAUTHORIZED");
  }

  if (token !== expected) {
    console.error("❌ Token não corresponde ao esperado");
    console.error("🔍 Token recebido:", token.substring(0, 4) + "..." + token.substring(token.length - 4));
    console.error("🔍 Token esperado:", expected.substring(0, 4) + "..." + expected.substring(expected.length - 4));
    console.error("📏 Tamanhos - Recebido:", token.length, "Esperado:", expected.length);
    throw new Error("UNAUTHORIZED");
  }

  // Token válido
  console.log("✅ Token de webhook válido");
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
  // Prioridade 1: chatId direto (já processado)
  const direct = msg?.chatId;
  if (direct) {
    const chatIdStr = String(direct);
    // Garante que tem @c.us, @g.us ou @lid no final
    if (chatIdStr.includes('@')) {
      return chatIdStr;
    }
  }

  // Prioridade 2: tenta inferir de from/to
  const from = msg?.from;
  const to = msg?.to;
  const fromMe = isFromMe(msg);
  
  // Se a mensagem é de você, o chatId é o destinatário (to)
  // Se a mensagem é de outro, o chatId é o remetente (from)
  const inferred = fromMe ? to : from;
  
  if (inferred) {
    const inferredStr = String(inferred);
    // Garante formato correto com @
    if (inferredStr.includes('@')) {
      return inferredStr;
    }
    // Se não tem @, adiciona @c.us (assumindo chat individual)
    return `${inferredStr}@c.us`;
  }

  // Fallback: retorna vazio (será validado depois)
  return "";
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
    
    // Log para debug
    console.log("📨 Webhook recebido:", {
      event: payload?.event,
      session: payload?.session || payload?.sessionName,
      hasMessage: !!payload?.message,
      messageType: payload?.message?.type,
      messageChatId: payload?.message?.chatId,
      messageFrom: payload?.message?.from,
    });

    // ✅ Formato real: { event, session, message }
    const sessionName: string | undefined =
      payload?.sessionName || payload?.session || payload?.instance || undefined;

    const msg = payload?.message ?? payload; // fallback se algum dia vier “flat”

    const chatId = extractChatId(msg);
    const messageId = extractMessageId(msg);
    const fromMe = isFromMe(msg);
    const text = extractText(msg);

    console.log("🔍 Extraído do webhook:", {
      chatId,
      messageId,
      fromMe,
      hasText: !!text,
      textPreview: text?.substring(0, 50),
    });

    if (!chatId || !messageId) {
      console.error("❌ chatId ou messageId ausentes:", {
        chatId,
        messageId,
        msgKeys: Object.keys(msg || {}),
        payloadKeys: Object.keys(payload || {}),
      });
      return NextResponse.json(
        {
          ok: false,
          error: "chatId/messageId ausentes",
          debug: {
            hasPayloadMessage: !!payload?.message,
            chatId,
            messageId,
            sessionName,
            msgFrom: msg?.from,
            msgTo: msg?.to,
            msgChatId: msg?.chatId,
          },
        },
        { status: 400 }
      );
    }

    // 1) Nunca responder mensagens enviadas por você (evita loop)
    if (fromMe) {
      console.log("⏭️ Mensagem ignorada: enviada por você");
      return NextResponse.json({ ok: true, skipped: "fromMe" });
    }

    // 2) Ignorar mensagens vazias/mídia sem texto (por enquanto)
    if (!text) {
      console.log("⏭️ Mensagem ignorada: sem texto");
      return NextResponse.json({ ok: true, skipped: "empty" });
    }
    
    console.log(`💬 Processando mensagem de ${chatId}: "${text.substring(0, 50)}..."`);

    // 3) Checar se IA está habilitada para esse chat
    // Normaliza o chatId para garantir formato consistente
    const normalizedChatId = chatId.includes('@') ? chatId : `${chatId}@c.us`;
    
    console.log(`🔍 Buscando configuração IA para chatId: ${normalizedChatId} (original: ${chatId})`);
    
    // Tenta buscar com o chatId normalizado primeiro
    let settings = await prisma.whatsAppChatSettings.findUnique({
      where: { chatId: normalizedChatId },
    });
    
    // Se não encontrou, tenta com o formato original
    if (!settings && chatId !== normalizedChatId) {
      settings = await prisma.whatsAppChatSettings.findUnique({
        where: { chatId },
      });
    }
    
    // Se ainda não encontrou, tenta variações
    if (!settings) {
      const variations = [
        chatId.replace(/@[^@]+$/, ''), // Sem sufixo
        chatId.includes('@c.us') ? chatId : `${chatId}@c.us`, // Com @c.us
      ];
      
      for (const variant of variations) {
        if (variant && variant !== chatId && variant !== normalizedChatId) {
          settings = await prisma.whatsAppChatSettings.findUnique({
            where: { chatId: variant },
          });
          if (settings) {
            console.log(`✅ Encontrado com variação: ${variant}`);
            // Atualiza para o formato normalizado
            await prisma.whatsAppChatSettings.update({
              where: { chatId: variant },
              data: { chatId: normalizedChatId },
            });
            settings.chatId = normalizedChatId;
            break;
          }
        }
      }
    }
    
    if (!settings) {
      console.log(`⚠️ Nenhuma configuração encontrada para chatId: ${chatId} (normalizado: ${normalizedChatId})`);
      console.log(`💡 Dica: Ative a IA para este chat usando o botão IA:ON`);
      return NextResponse.json({ ok: true, skipped: "ai_off", chatId: normalizedChatId });
    }
    
    if (!settings.aiEnabled) {
      console.log(`⚠️ IA desabilitada para chatId: ${normalizedChatId}`);
      return NextResponse.json({ ok: true, skipped: "ai_off", chatId: normalizedChatId });
    }
    
    console.log(`✅ IA habilitada para chatId: ${normalizedChatId}, gerando resposta...`);

    // 4) Idempotência
    const already = await prisma.whatsAppAiReplyLog.findUnique({
      where: { messageId },
    });
    if (already) {
      console.log(`⏭️ Mensagem ${messageId} já foi respondida anteriormente`);
      return NextResponse.json({ ok: true, skipped: "already_replied" });
    }
    
    console.log(`🤖 Gerando resposta da IA para: "${text.substring(0, 50)}..."`);

    // 5) Buscar histórico recente para dar contexto à IA
    // Usa o chatId normalizado para buscar histórico
    const chatIdForHistory = normalizedChatId || chatId;
    let messageHistory: Array<{ role: "user" | "assistant"; content: string; timestamp?: number }> = [];
    try {
      const history = await wppConnectClient.getChatHistory(chatIdForHistory, 20, sessionName);
      const msgs = (history as any)?.messages ?? (history as any)?.data ?? [];
      
      if (Array.isArray(msgs) && msgs.length > 0) {
        // Processa mensagens do histórico (últimas 15 para contexto)
        const recentMsgs = msgs.slice(-15);
        for (const msg of recentMsgs) {
          const msgText = (msg?.body || msg?.text || msg?.caption || "").toString().trim();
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
        
        console.log(`📚 Histórico carregado: ${messageHistory.length} mensagens para contexto`);
      }
    } catch (error: any) {
      console.warn("⚠️ Erro ao buscar histórico (continuando sem contexto):", error.message);
      // Continua sem histórico se houver erro
    }

    // 6) Gerar resposta via IA (com timeout para resposta rápida)
    const startTime = Date.now();
    const { generateAiReply } = await import("@/lib/ai");
    
    let replyRaw: string;
    try {
      // Timeout de 10 segundos para gerar resposta (aumentado para respostas mais completas)
      replyRaw = await Promise.race([
        generateAiReply({
          chatId,
          userMessage: text,
          messageHistory,
        }),
        new Promise<string>((_, reject) =>
          setTimeout(() => reject(new Error("TIMEOUT")), 10000)
        ),
      ]);
    } catch (error: any) {
      // Se timeout ou erro, usa resposta padrão rápida
      console.warn("IA timeout ou erro, usando resposta padrão:", error.message);
      replyRaw = "Olá! Recebi sua mensagem. Como posso ajudar você hoje?";
    }

    const reply =
      (replyRaw || "").trim() ||
      "Entendi. Você pode me passar mais detalhes para eu te ajudar?";

    const aiResponseTime = Date.now() - startTime;
    console.log(`⏱️ Tempo de resposta da IA: ${aiResponseTime}ms`);

    // 7) Enviar resposta
    // ✅ IMPORTANTE: manda o chatId completo. Seu WPPConnect aceita telnumber com '@'
    // Usa o chatId normalizado para garantir consistência
    const chatIdToSend = normalizedChatId || chatId;
    console.log(`📤 Enviando resposta para ${chatIdToSend}: "${reply.substring(0, 50)}..."`);
    await wppConnectClient.sendMessage(chatIdToSend, reply, sessionName);
    console.log(`✅ Resposta enviada com sucesso para ${chatIdToSend}!`);

    // 8) Registrar log (usa chatId normalizado)
    await prisma.whatsAppAiReplyLog.create({
      data: { messageId, chatId: chatIdToSend, repliedAt: new Date() },
    });

    return NextResponse.json({ 
      ok: true, 
      chatId,
      messageId,
      replyLength: reply.length 
    });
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
    
    // Log detalhado para debug
    console.error("Erro detalhado:", {
      message: e?.message,
      stack: e?.stack,
      name: e?.name,
    });
    
    return NextResponse.json({ 
      ok: false, 
      error: "Erro no incoming",
      details: process.env.NODE_ENV === 'development' ? e?.message : undefined
    }, { status: 500 });
  }
}
