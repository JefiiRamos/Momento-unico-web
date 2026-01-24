import OpenAI from "openai";
import knowledge from "./ai/photography_knowledge-pt-BR.json";

type GenerateAiReplyArgs = {
  chatId: string;
  userMessage: string;
  contactName?: string;
  messageHistory?: Array<{
    role: "user" | "assistant";
    content: string;
    timestamp?: number;
  }>;
};

function getOpenAiClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY não configurada no ambiente");
  return new OpenAI({ apiKey });
}

/**
 * Normaliza texto para comparações simples (evita repetir perguntas já respondidas).
 */
function normalizeText(s: string) {
  return (s || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Detecta se o cliente só cumprimentou (pra resposta mais acolhedora).
 */
function isGreeting(text: string) {
  const t = normalizeText(text);
  return (
    t === "oi" ||
    t === "olá" ||
    t === "ola" ||
    t.startsWith("oi ") ||
    t.startsWith("olá ") ||
    t.startsWith("ola ") ||
    t.includes("bom dia") ||
    t.includes("boa tarde") ||
    t.includes("boa noite")
  );
}

/**
 * Detecta intenção de orçamento/preço.
 */
function isAskingPrice(text: string) {
  const t = normalizeText(text);
  return (
    t.includes("preço") ||
    t.includes("valor") ||
    t.includes("quanto") ||
    t.includes("orçamento") ||
    t.includes("orcamento") ||
    t.includes("tabela") ||
    t.includes("pacote")
  );
}

/**
 * Mensagem de boas-vindas focada em FOTOS DE PARTO:
 * já direciona para data provável do parto + local + interesse/agendamento.
 */
function getWelcomeMessage() {
  const hour = new Date().getHours();

  let greeting = "Olá";
  if (hour >= 5 && hour < 12) greeting = "Bom dia";
  else if (hour >= 12 && hour < 18) greeting = "Boa tarde";
  else greeting = "Boa noite";

  return `${greeting}! Seja bem-vinda ao Momento Único 📸✨

Eu trabalho com fotografia de parto.
Qual a data prevista (DPP) do seu parto e em qual hospital/maternidade vai ser?

Você tem interesse em registrar o parto? Se quiser, já posso deixar um pré-agendamento e te explico como funciona.`;
}

export async function generateAiReply({
  chatId,
  userMessage,
  contactName,
  messageHistory = [],
}: GenerateAiReplyArgs): Promise<string> {
  const client = getOpenAiClient();

  // ✅ Verifica se é a PRIMEIRA interação ou se precisa de boas-vindas
  const isGreetingMessage = isGreeting(userMessage);
  const totalMessages = messageHistory.length;
  
  // Verifica se já demos a mensagem de boas-vindas correta (mencionando "parto" ou "DPP")
  const hasCorrectWelcome = messageHistory.some((msg) => {
    if (msg.role !== "assistant") return false;
    const content = (msg.content || "").toLowerCase();
    return content.includes("parto") || content.includes("dpp") || content.includes("maternidade");
  });
  
  // Verifica se há mensagens recentes (últimas 24h)
  const now = Date.now();
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const recentMessages = messageHistory.filter((msg) => {
    const ts = msg.timestamp || 0;
    return ts > oneDayAgo;
  });
  
  // É primeira interação se:
  // 1. Não há histórico, OU
  // 2. Não há mensagens recentes (conversa abandonada há mais de 24h), OU
  // 3. Nunca demos a mensagem de boas-vindas correta (sobre parto)
  const isFirstInteraction =
    totalMessages === 0 ||
    recentMessages.length === 0 ||
    (!hasCorrectWelcome && totalMessages < 5);

  // Saudação + (primeira interação OU nunca demos boas-vindas corretas) => manda boas-vindas focada em parto
  if (isGreetingMessage && (isFirstInteraction || !hasCorrectWelcome)) {
    console.log(`🎉 [AI] Enviando boas-vindas (Parto) - isFirstInteraction: ${isFirstInteraction}, hasCorrectWelcome: ${hasCorrectWelcome}, totalMessages: ${totalMessages}`);
    return getWelcomeMessage();
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const brandName = knowledge?.brand?.name || "Momento Único";
  const city = knowledge?.brand?.city || "Brasil";
  const tone = knowledge?.brand?.tone || "acolhedor, profissional e objetivo";

  const services = Array.isArray(knowledge?.services) ? knowledge.services : [];
  const rules = knowledge?.rules || {};
  const scheduling = knowledge?.scheduling || {};
  const handoffTriggers = Array.isArray(knowledge?.handoffTriggers)
    ? knowledge.handoffTriggers
    : [];

  // Resumo de serviços (curto e legível)
  const servicesSummary =
    services.length > 0
      ? services
          .slice(0, 10)
          .map((s: any) => {
            const parts = [
              s?.name ? `• ${s.name}` : "• Serviço",
              s?.duration ? `${s.duration}` : null,
              typeof s?.startingPrice === "number"
                ? `a partir de R$ ${s.startingPrice}`
                : null,
            ].filter(Boolean);
            return parts.join(" — ");
          })
          .join("\n")
      : "• (ainda não cadastramos os serviços aqui)";

  const rulesSummary = [
    rules?.deliveryTime ? `- Entrega: ${rules.deliveryTime}` : null,
    rules?.bookingPolicy ? `- Reserva: ${rules.bookingPolicy}` : null,
    rules?.reschedulePolicy ? `- Remarcação: ${rules.reschedulePolicy}` : null,
    Array.isArray(rules?.paymentMethods) && rules.paymentMethods.length
      ? `- Pagamento: ${rules.paymentMethods.join(", ")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const schedulingSummary = [
    Array.isArray(scheduling?.availableDays) && scheduling.availableDays.length
      ? `- Dias: ${scheduling.availableDays.join(", ")}`
      : null,
    scheduling?.hours ? `- Horários: ${scheduling.hours}` : null,
    scheduling?.leadTime ? `- Antecedência: ${scheduling.leadTime}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  // Perguntas padrão para AGENDAR PARTO (substitui "ensaio")
  const bookingQuestionsSummary = [
    "- Qual a data prevista do parto (DPP)?",
    "- Em qual hospital/maternidade vai ser?",
    "- É parto normal ou cesárea? (se já souber)",
    "- Você já está internada ou ainda é previsto?",
    "- Quer garantir um pré-agendamento para ficar na lista de disponibilidade?",
  ].join("\n");

  const nameHint = contactName ? `Nome do contato: ${contactName}\n` : "";

  // Histórico recente (últimas 10 mensagens)
  const recentHistory = messageHistory.slice(-10);

  // Fast path de cumprimento bem no comecinho
  const greetingFastPath = isGreeting(userMessage) && recentHistory.length <= 2;

  // Intenção de preço/orçamento
  const priceIntent = isAskingPrice(userMessage);

  /**
   * SYSTEM: regras + estilo conversacional.
   * Ajustado para "fotografia de parto".
   */
  const system = [
    `Você é um atendente humano e profissional do estúdio de fotografia "${brandName}" em ${city}, respondendo via WhatsApp.`,
    `O foco do atendimento é fotografia de parto (registro do nascimento).`,
    `Tom e estilo: ${tone}. Soe natural, caloroso e confiável. Nada de texto engessado.`,
    "",
    "FORMA DE RESPONDER (WhatsApp):",
    "- Respostas curtas, claras e simpáticas (1 a 4 frases na maioria dos casos).",
    "- Use linguagem próxima: 'Perfeito', 'Que legal', 'Entendi', 'Sem problema'.",
    "- Faça 1 pergunta por vez; no máximo 2 quando fizer sentido.",
    "- Não faça listas gigantes. Se precisar, use no máximo 3 bullets curtos.",
    "",
    "REGRAS DE VERDADE:",
    "- Você NÃO pode inventar preços, disponibilidade, endereço, prazos ou políticas.",
    "- Use APENAS o que está na base fornecida.",
    "- Se algo não estiver na base, diga que vai confirmar com o fotógrafo/equipe e peça só o essencial.",
    "",
    "MEMÓRIA:",
    "- Você tem contexto da conversa. Não repita perguntas que o cliente já respondeu.",
    "- Se o cliente já informou DPP/hospital/tipo de parto (normal/cesárea), use isso e avance.",
    "",
    "AGENDAMENTO (PARTO):",
    "- Objetivo é chegar rapidamente em: DPP + hospital/maternidade + interesse em pré-agendar.",
    "- Se o parto for iminente (hoje/amanhã) ou urgência, encaminhe para humano com prioridade.",
    "- Quando tiver DPP + local + intenção de agendar, faça uma confirmação final resumida e diga que vai alinhar disponibilidade com a equipe.",
    "",
    "ESCALONAMENTO PARA HUMANO:",
    "- Se houver reclamação, negociação difícil, reembolso, urgência para 'amanhã/hoje', ou algo sensível/fora da base: encaminhe para humano com cuidado.",
    "",
    "OBJETIVO:",
    "- Acolher, entender rapidamente o pedido e encaminhar para orçamento/pré-agendamento com eficiência.",
  ].join("\n");

  const context = [
    "BASE DO ESTÚDIO (fonte única):",
    "",
    "SERVIÇOS (resumo):",
    servicesSummary,
    "",
    rulesSummary ? `POLÍTICAS:\n${rulesSummary}\n` : "",
    schedulingSummary ? `AGENDA (referência):\n${schedulingSummary}\n` : "",
    "PERGUNTAS PARA PRÉ-AGENDAR (use aos poucos):",
    bookingQuestionsSummary,
    "",
    handoffTriggers.length
      ? `ENCAMINHAR PARA HUMANO SE APARECER:\n- ${handoffTriggers.join("\n- ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: system },
    { role: "system", content: context },
  ];

  for (const msg of recentHistory) {
    if (msg.role === "user") {
      messages.push({ role: "user", content: msg.content });
    } else {
      messages.push({ role: "assistant", content: msg.content });
    }
  }

  // Direcionadores opcionais (sem forçar demais)
  if (greetingFastPath) {
    messages.push({
      role: "system",
      content:
        "O cliente acabou de cumprimentar. Responda com acolhimento e direcione para fotografia de parto: peça DPP e hospital/maternidade (no máximo 2 perguntas).",
    });
  }

  if (priceIntent) {
    messages.push({
      role: "system",
      content:
        "O cliente pediu preço/orçamento. Responda com os pacotes/valores disponíveis na base (se existirem). Em seguida, faça 1 pergunta objetiva para avançar: DPP ou hospital/maternidade.",
    });
  }

  messages.push({
    role: "user",
    content: `${nameHint}${userMessage}`,
  });

  // Timeout de 12 segundos
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const resp = await client.chat.completions.create(
      {
        model,
        temperature: 0.5,
        max_tokens: 420,
        messages,
      },
      // Mantive seu padrão de timeout; alguns SDKs não usam AbortController aqui,
      // mas deixo como você já estava usando.
      { timeout: 12000 }
    );

    clearTimeout(timeoutId);

    const text = resp.choices?.[0]?.message?.content?.trim() || "";

    return text || getWelcomeMessage();
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error?.name === "AbortError" || error?.message?.includes("timeout")) {
      return getWelcomeMessage();
    }

    console.error("Erro ao gerar resposta da IA:", error);
    return getWelcomeMessage();
  }
}
