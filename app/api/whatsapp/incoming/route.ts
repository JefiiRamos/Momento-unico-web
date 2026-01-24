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
    console.log("📨 [INCOMING] ===== WEBHOOK RECEBIDO =====");
    console.log("📨 [INCOMING] Headers recebidos:", Object.fromEntries(req.headers.entries()));
    requireWebhookToken(req);

    const payload = await req.json();
    
    // Log detalhado para debug
    console.log("📨 [INCOMING] Webhook recebido:", {
      event: payload?.event,
      session: payload?.session || payload?.sessionName,
      hasMessage: !!payload?.message,
      messageType: payload?.message?.type,
      messageChatId: payload?.message?.chatId,
      messageFrom: payload?.message?.from,
      messageTo: payload?.message?.to,
      messageFromMe: payload?.message?.fromMe,
      messageBody: payload?.message?.body?.substring(0, 50),
      messageContent: payload?.message?.content?.substring(0, 50),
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
      sessionName,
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
      console.log("⏭️ [INCOMING] Mensagem ignorada: enviada por você");
      return NextResponse.json({ ok: true, skipped: "fromMe" });
    }

    // 2) Ignorar mensagens vazias/mídia sem texto (por enquanto)
    if (!text) {
      console.log("⏭️ [INCOMING] Mensagem ignorada: sem texto");
      return NextResponse.json({ ok: true, skipped: "empty" });
    }
    
    console.log(`💬 [INCOMING] Mensagem recebida de ${chatId}: "${text.substring(0, 50)}..."`);

    // ✅ DESATIVADO: O processamento de IA agora é feito APENAS pelo frontend via /api/whatsapp/process-ai
    // Isso evita duplicação de respostas (webhook + frontend processando a mesma mensagem)
    // O webhook apenas registra a mensagem recebida, o frontend detecta e dispara a IA
    
    console.log(`📝 [INCOMING] Webhook registrou mensagem. IA será processada pelo frontend.`);
    
    // Responde imediatamente (202 Accepted)
    return NextResponse.json({ 
      ok: true, 
      accepted: true,
      message: "Mensagem recebida. IA será processada pelo frontend."
    }, { status: 202 });

    // ========== CÓDIGO DE IA DESATIVADO - INÍCIO ==========
    // O código abaixo foi desativado para evitar duplicação
    // O frontend agora é responsável por processar a IA via /api/whatsapp/process-ai
    /*
    const processMessage_DISABLED = async () => {
      try {
        // 3) Checar se IA está habilitada para esse chat
        // ✅ Preserva o formato original do chatId (@c.us, @g.us, @lid, @Lid, etc.)
        // Mesma lógica do frontend getChatKey
        const normalizedChatId = chatId.includes('@') ? chatId : `${chatId}@c.us`;
        
        console.log(`🔍 [IA] Buscando configuração IA para chatId: ${normalizedChatId} (original: ${chatId})`);
        
        // ✅ Tenta buscar com o chatId exato primeiro (preserva @g.us, @lid, etc.)
        let settings = await Promise.race([
          prisma.whatsAppChatSettings.findUnique({
            where: { chatId: normalizedChatId },
          }),
          new Promise<any>((_, reject) =>
            setTimeout(() => reject(new Error("DB_TIMEOUT")), 2000)
          ),
        ]).catch((err) => {
          console.error(`❌ [IA] Erro ao buscar settings com ${normalizedChatId}:`, err);
          return null;
        });
        
        console.log(`🔍 [IA] Resultado busca 1 (${normalizedChatId}):`, settings ? `✅ encontrado (aiEnabled=${settings.aiEnabled})` : '❌ não encontrado');
        
        // Se não encontrou, tenta com o formato original (com timeout)
        if (!settings && chatId !== normalizedChatId) {
          console.log(`🔍 [IA] Tentando busca 2 com formato original: ${chatId}`);
          settings = await Promise.race([
            prisma.whatsAppChatSettings.findUnique({
              where: { chatId },
            }),
            new Promise<any>((_, reject) =>
              setTimeout(() => reject(new Error("DB_TIMEOUT")), 2000)
            ),
          ]).catch((err) => {
            console.error(`❌ [IA] Erro ao buscar settings com ${chatId}:`, err);
            return null;
          });
          console.log(`🔍 [IA] Resultado busca 2 (${chatId}):`, settings ? `✅ encontrado` : '❌ não encontrado');
        }
        
        // ✅ Se ainda não encontrou, tenta variações comuns (@c.us, @g.us, @lid)
        if (!settings) {
          console.log(`🔍 [IA] Tentando busca 3 com variações...`);
          const variants: string[] = [];
          
          // Se já tem @, tenta variações do mesmo número
          if (normalizedChatId.includes('@')) {
            const baseNumber = normalizedChatId.split('@')[0];
            variants.push(`${baseNumber}@c.us`, `${baseNumber}@g.us`, `${baseNumber}@lid`, `${baseNumber}@Lid`);
          } else {
            // Se não tem @, tenta adicionar @c.us
            variants.push(`${normalizedChatId}@c.us`);
          }
          
          // Remove duplicatas
          const uniqueVariants = [...new Set(variants)].filter(v => v !== chatId && v !== normalizedChatId);
          
          console.log(`🔍 [IA] Tentando ${uniqueVariants.length} variações:`, uniqueVariants);
          
          for (const variant of uniqueVariants) {
            const found = await Promise.race([
              prisma.whatsAppChatSettings.findUnique({
                where: { chatId: variant },
              }),
              new Promise<any>((_, reject) =>
                setTimeout(() => reject(new Error("DB_TIMEOUT")), 2000)
              ),
            ]).catch(() => null);
            
            if (found) {
              console.log(`✅ [IA] Encontrado com variação: ${variant} → normalizando para ${normalizedChatId}`);
              settings = found;
              // Atualiza para o formato normalizado (sem await para não bloquear)
              prisma.whatsAppChatSettings.update({
                where: { chatId: variant },
                data: { chatId: normalizedChatId },
              }).catch(() => {}); // Ignora erro de atualização
              settings.chatId = normalizedChatId;
              break;
            }
          }
        }
        
        if (!settings) {
          console.log(`⚠️ [IA] Nenhuma configuração encontrada para chatId: ${chatId} (normalizado: ${normalizedChatId})`);
          console.log(`💡 [IA] Dica: Ative a IA para este chat usando o botão IA:ON`);
          console.log(`💡 [IA] Verifique se existe registro no banco com chatId igual a: ${normalizedChatId}`);
          return; // Retorna do processamento
        }
        
        console.log(`✅ [IA] Configuração encontrada:`, {
          chatId: settings.chatId,
          aiEnabled: settings.aiEnabled,
          normalizedChatId,
        });
        
        if (!settings.aiEnabled) {
          console.log(`⚠️ [IA] IA desabilitada para chatId: ${normalizedChatId}`);
          return; // Retorna do processamento
        }

        console.log(`✅ IA habilitada para chatId: ${normalizedChatId}, gerando resposta...`);

        // 4) Idempotência (com timeout)
        const already = await Promise.race([
          prisma.whatsAppAiReplyLog.findUnique({
            where: { messageId },
          }),
          new Promise<any>((_, reject) =>
            setTimeout(() => reject(new Error("DB_TIMEOUT")), 2000)
          ),
        ]).catch(() => null);
        
        if (already) {
          console.log(`⏭️ Mensagem ${messageId} já foi respondida anteriormente`);
          return; // Retorna do processamento, não da função principal
        }
    
        console.log(`🤖 Gerando resposta da IA para: "${text.substring(0, 50)}..."`);

        // 5) Buscar histórico recente para dar contexto à IA
        // Usa o chatId normalizado para buscar histórico
        const chatIdForHistory = normalizedChatId || chatId;
        let messageHistory: Array<{ role: "user" | "assistant"; content: string; timestamp?: number }> = [];
        try {
          // Timeout reduzido para histórico (5 segundos)
          const history = await Promise.race([
            wppConnectClient.getChatHistory(chatIdForHistory, 20, sessionName),
            new Promise<any>((_, reject) =>
              setTimeout(() => reject(new Error("HISTORY_TIMEOUT")), 5000)
            ),
          ]);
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

        // 6) Gerar resposta via IA (com timeout reduzido para resposta mais rápida)
        const startTime = Date.now();
        const { generateAiReply } = await import("@/lib/ai");
        
        let replyRaw: string;
        try {
          // ✅ Timeout aumentado para 10 segundos para permitir respostas mais completas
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
        const hourFallback = new Date().getHours();
        let fallbackGreeting = "Olá";
        if (hourFallback >= 5 && hourFallback < 12) fallbackGreeting = "Bom dia";
        else if (hourFallback >= 12 && hourFallback < 18) fallbackGreeting = "Boa tarde";
        else fallbackGreeting = "Boa noite";
        const fallbackMessage = `${fallbackGreeting}! Seja bem-vinda ao Momento Único 📸✨

Eu trabalho com fotografia de parto.
Qual a data prevista (DPP) do seu parto e em qual hospital/maternidade vai ser?

Você tem interesse em registrar o parto? Se quiser, já posso deixar um pré-agendamento e te explico como funciona.`;
        
        const reply =
          (replyRaw || "").trim() ||
          fallbackMessage;

        const aiResponseTime = Date.now() - startTime;
        console.log(`⏱️ Tempo de resposta da IA: ${aiResponseTime}ms`);

        // 7) Enviar resposta (com timeout)
        // ✅ IMPORTANTE: manda o chatId completo. Seu WPPConnect aceita telnumber com '@'
        // Usa o chatId normalizado para garantir consistência
        const chatIdToSend = normalizedChatId || chatId;
        console.log(`📤 Enviando resposta para ${chatIdToSend}: "${reply.substring(0, 50)}..."`);
        
        try {
          await Promise.race([
            wppConnectClient.sendMessage(chatIdToSend, reply, sessionName),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error("SEND_TIMEOUT")), 8000)
            ),
          ]);
          console.log(`✅ Resposta enviada com sucesso para ${chatIdToSend}!`);
        } catch (sendError: any) {
          console.error(`❌ Erro ao enviar mensagem:`, sendError.message);
          // Não bloqueia o log mesmo se falhar o envio
        }

        // 8) Registrar log (usa chatId normalizado) - sem await para não bloquear
        prisma.whatsAppAiReplyLog.create({
          data: { messageId, chatId: chatIdToSend, repliedAt: new Date() },
        }).catch((err) => {
          console.error("Erro ao salvar log (não crítico):", err);
        });

        console.log(`✅ Processamento completo para mensagem ${messageId}`);
      } catch (processError: any) {
        console.error("❌ Erro no processamento em background:", processError);
      }
    };
    processMessage_DISABLED();
    */
    // ========== CÓDIGO DE IA DESATIVADO - FIM ==========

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
