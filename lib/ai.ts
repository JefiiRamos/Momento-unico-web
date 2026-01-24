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
 * Gera resposta da IA usando base de conhecimento (JSON).
 * Foco: atendimento humano + direcionamento para orçamento/agendamento.
 */
function getWelcomeMessage() {
  const hour = new Date().getHours();

  let greeting = "Olá";
  if (hour >= 5 && hour < 12) greeting = "Bom dia";
  else if (hour >= 12 && hour < 18) greeting = "Boa tarde";
  else greeting = "Boa noite";

  return `${greeting}! Seja bem-vindo(a) ao Momento Único 📸✨  
Como posso ajudar você hoje?`;
}

export async function generateAiReply({
  chatId,
  userMessage,
  contactName,
  messageHistory = [],
}: GenerateAiReplyArgs): Promise<string> {
  const client = getOpenAiClient();

  // ✅ Verifica se é a PRIMEIRA interação verificando se há poucas mensagens no histórico
  // E se a mensagem do usuário parece ser uma saudação/primeiro contato
  const isGreetingMessage = isGreeting(userMessage);
  const hasRecentAiResponse = messageHistory.filter(msg => msg.role === "assistant").length > 0;
  const totalMessages = messageHistory.length;
  
  // Considera primeira interação se:
  // - Não há respostas da IA no histórico OU
  // - Histórico tem poucas mensagens (< 3) E a mensagem atual é uma saudação
  const isFirstInteraction = !hasRecentAiResponse || (totalMessages < 3 && isGreetingMessage);
  
  if (isFirstInteraction && isGreetingMessage) {
    // É a primeira interação com saudação - envia mensagem de boas-vindas
    console.log(`🎉 [AI] Primeira interação detectada - enviando boas-vindas`);
    return getWelcomeMessage();
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const brandName = knowledge?.brand?.name || "Momento Único";
  const city = knowledge?.brand?.city || "Brasil";
  const tone = knowledge?.brand?.tone || "acolhedor, profissional e objetivo";

  const services = Array.isArray(knowledge?.services) ? knowledge.services : [];
  const rules = knowledge?.rules || {};
  const scheduling = knowledge?.scheduling || {};
  const questionsToBook = Array.isArray(knowledge?.questionsToBook)
    ? knowledge.questionsToBook
    : [];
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

  const bookingQuestionsSummary =
    questionsToBook.length > 0
      ? questionsToBook.slice(0, 8).map((q: string) => `- ${q}`).join("\n")
      : [
          "- Qual tipo de ensaio você quer?",
          "- Você tem uma data em mente? (me diga 2 opções de dia/horário)",
          "- Qual bairro/locação?",
          "- Quantas pessoas vão participar?",
        ].join("\n");

  const nameHint = contactName ? `Nome do contato: ${contactName}\n` : "";

  // Histórico recente (últimas 10 mensagens)
  const recentHistory = messageHistory.slice(-10);

  // Pequena proteção: se só cumprimentou, direciona de forma humana
  const greetingFastPath =
    isGreeting(userMessage) && recentHistory.length <= 2
      ? true
      : false;

  // Também ajuda a ajustar a “forma” quando cliente pede preço
  const priceIntent = isAskingPrice(userMessage);

  /**
   * SYSTEM: regras + estilo conversacional.
   * Mantém suas restrições, mas humaniza a forma de falar.
   */
  const system = [
    `Você é um atendente humano e profissional do estúdio de fotografia "${brandName}" em ${city}, respondendo via WhatsApp.`,
    `Tom e estilo: ${tone}. Soe natural, caloroso e confiável. Nada de texto engessado.`,
    "",
    "FORMA DE RESPONDER (WhatsApp):",
    "- Respostas curtas, claras e simpáticas (1 a 4 frases na maioria dos casos).",
    "- Use linguagem próxima: 'Perfeito', 'Que legal', 'Entendi', 'Sem problema'.",
    "- Pode usar 1 pergunta por vez; no máximo 2 quando fizer sentido.",
    "- Não faça listas gigantes. Se precisar, use no máximo 3 bullets curtos.",
    "",
    "REGRAS DE VERDADE:",
    "- Você NÃO pode inventar preços, disponibilidade, endereço, prazos ou políticas.",
    "- Use APENAS o que está na base fornecida.",
    "- Se algo não estiver na base, diga que vai confirmar com o fotógrafo/equipe e peça só o essencial.",
    "",
    "MEMÓRIA:",
    "- Você tem contexto da conversa. Não repita perguntas que o cliente já respondeu.",
    "- Se o cliente já informou data/horário/bairro/tipo de ensaio, use isso e avance.",
    "",
    "AGENDAMENTO:",
    "- Para agendar, sempre peça 2 opções de dia/horário (se ainda não tiver).",
    "- Quando tiver tipo de ensaio + 2 opções de dia/horário + bairro/locação, faça uma confirmação final resumida.",
    "",
    "ESCALONAMENTO PARA HUMANO:",
    "- Se houver reclamação, negociação difícil, reembolso, urgência para 'amanhã', ou algo sensível/fora da base: encaminhe para humano com cuidado.",
    "",
    "OBJETIVO:",
    "- Acolher, entender rapidamente o pedido e encaminhar para orçamento/agendamento com eficiência.",
  ].join("\n");

  const context = [
    "BASE DO ESTÚDIO (fonte única):",
    "",
    "SERVIÇOS (resumo):",
    servicesSummary,
    "",
    rulesSummary ? `POLÍTICAS:\n${rulesSummary}\n` : "",
    schedulingSummary ? `AGENDA (referência):\n${schedulingSummary}\n` : "",
    "PERGUNTAS PARA AGENDAR (use aos poucos):",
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

  // Direcionadores opcionais (sem “forçar” demais o modelo)
  if (greetingFastPath) {
    messages.push({
      role: "system",
      content:
        "O cliente acabou de cumprimentar. Responda com acolhimento e pergunte como pode ajudar (uma pergunta só).",
    });
  }

  if (priceIntent) {
    messages.push({
      role: "system",
      content:
        "O cliente pediu preço/orçamento. Responda primeiro com os serviços/pacotes e valores disponíveis na base (se existirem). Em seguida, faça 1 pergunta objetiva para avançar (tipo de ensaio ou preferência).",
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
        temperature: 0.5, // um pouco mais humano sem perder consistência
        max_tokens: 420,
        messages,
      },
      { timeout: 12000 }
    );

    clearTimeout(timeoutId);

    const text = resp.choices?.[0]?.message?.content?.trim() || "";

    return (
      text ||
      getWelcomeMessage()
    );
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error?.name === "AbortError" || error?.message?.includes("timeout")) {
      return getWelcomeMessage();
    }

    console.error("Erro ao gerar resposta da IA:", error);
    return getWelcomeMessage();
  }
}
