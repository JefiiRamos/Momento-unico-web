import OpenAI from "openai";

// ✅ Evita alias no JSON (reduz chance de "Cannot find module")
// Se seu arquivo estiver mesmo em: momento-unico-web/lib/ai/photography_knowledge-pt-BR.json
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

/**
 * Cria o client só quando for usar (evita crash no build/import)
 */
function getOpenAiClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY não configurada no ambiente");
  return new OpenAI({ apiKey });
}

/**
 * Gera resposta da IA usando "base de conhecimento" do estúdio (JSON).
 * Foco: atendimento de fotógrafos + agendamento de ensaio/reunião.
 */
export async function generateAiReply({
  chatId,
  userMessage,
  contactName,
  messageHistory = [],
}: GenerateAiReplyArgs): Promise<string> {
  const client = getOpenAiClient();

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  // Extrai dados do JSON de conhecimento (com defaults seguros)
  const brandName = knowledge?.brand?.name || "Momento Único";
  const city = knowledge?.brand?.city || "Brasil";
  const tone = knowledge?.brand?.tone || "educado, objetivo, acolhedor";

  const services = Array.isArray(knowledge?.services) ? knowledge.services : [];
  const rules = knowledge?.rules || {};
  const scheduling = knowledge?.scheduling || {};
  const questionsToBook = Array.isArray(knowledge?.questionsToBook)
    ? knowledge.questionsToBook
    : [];
  const handoffTriggers = Array.isArray(knowledge?.handoffTriggers)
    ? knowledge.handoffTriggers
    : [];

  // Monta um resumo enxuto da base (evita prompt gigante)
  const servicesSummary =
    services.length > 0
      ? services
          .slice(0, 10)
          .map((s: any) => {
            const parts = [
              s?.name ? `• ${s.name}` : "• Serviço",
              s?.duration ? `(${s.duration})` : null,
              s?.includes ? `Inclui: ${s.includes}` : null,
              typeof s?.startingPrice === "number"
                ? `A partir de R$ ${s.startingPrice}`
                : null,
            ].filter(Boolean);
            return parts.join(" — ");
          })
          .join("\n")
      : "• (serviços não cadastrados ainda)";

  const rulesSummary = [
    rules?.deliveryTime ? `- Prazo de entrega: ${rules.deliveryTime}` : null,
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
          "- Qual data e horário você prefere? (me diga 2 opções)",
          "- Qual bairro/locação?",
          "- Quantas pessoas?",
        ].join("\n");

  const nameHint = contactName ? `Nome do contato: ${contactName}\n` : "";

  const system = [
    `Você é um atendente profissional via WhatsApp do estúdio de fotografia "${brandName}" em ${city}.`,
    `Você representa fotógrafos profissionais especializados em ensaios fotográficos de alta qualidade.`,
    `Seu tom: ${tone}, profissional, mas acolhedor e próximo.`,
    "",
    "CONTEXTO PROFISSIONAL:",
    "- Você trabalha com fotógrafos profissionais que valorizam qualidade, criatividade e atenção aos detalhes.",
    "- Os ensaios são personalizados e cuidadosamente planejados para capturar momentos únicos.",
    "- A equipe é experiente e dedicada a entregar resultados excepcionais.",
    "",
    "MEMÓRIA E CONTEXTO:",
    "- Você TEM MEMÓRIA da conversa anterior. Use as mensagens anteriores para entender o que já foi dito.",
    "- NUNCA repita perguntas que já foram respondidas pelo cliente.",
    "- Se o cliente já informou algo (tipo de ensaio, data, horário, bairro, etc.), você JÁ SABE e não precisa perguntar novamente.",
    "- Use as informações já coletadas para fazer perguntas novas ou avançar no agendamento.",
    "- Se o cliente fizer uma pergunta, responda diretamente. Não faça perguntas desnecessárias.",
    "",
    "REGRAS OBRIGATÓRIAS:",
    "- Responda em PT-BR de forma natural e profissional, como um atendente real.",
    "- Seja direto mas completo (2 a 5 frases quando necessário para confirmação).",
    "- SEMPRE responda a pergunta do cliente primeiro, antes de fazer outras perguntas.",
    "- Demonstre conhecimento sobre fotografia profissional quando relevante.",
    "- Nunca invente: preços, disponibilidade, endereço, prazos ou políticas. Use SOMENTE a base fornecida.",
    "- Se faltar dado para agendar, faça 1 ou 2 perguntas objetivas por vez (não faça questionário gigante).",
    "- Quando o cliente quiser agendar, peça sempre 2 opções de dia/horário.",
    "- Se houver pedido sensível/complexo (negociação, reclamação, reembolso, urgência para amanhã), encaminhe para um humano.",
    "- Não peça dados sensíveis desnecessários; no máximo nome e informações do endereço.",
    "- Valorize a qualidade profissional e a experiência única que o estúdio oferece.",
    "- Se o cliente apenas cumprimentar, cumprimente de volta e pergunte como pode ajudar.",
    "- Se o cliente perguntar sobre algo que não está na base de conhecimento, seja honesto e diga que vai verificar com o fotógrafo.",
    "",
    "CONFIRMAÇÃO FINAL:",
    "- Quando você tiver coletado TODAS as informações necessárias (tipo de ensaio, 2 opções de data/horário, bairro/endereço),",
    "- Faça uma CONFIRMAÇÃO FINAL clara e completa, resumindo TUDO que foi combinado:",
    "  * Tipo de ensaio (individual, casal, família, evento)",
    "  * Estilo/preferências mencionadas (se houver)",
    "  * Primeira opção: dia e horário",
    "  * Segunda opção: dia e horário",
    "  * Bairro/endereço",
    "- Use uma linguagem profissional e acolhedora na confirmação.",
    "- Após a confirmação, diga que o fotógrafo entrará em contato em breve para finalizar os detalhes.",
    "",
    "QUANDO O CLIENTE PEDIR PREÇO:",
    "- Ofereça um resumo dos serviços/pacotes disponíveis com os valores da base de conhecimento.",
    "- Destaque o valor profissional e a qualidade do trabalho.",
    "- Diga que confirma valores finais após entender o tipo de ensaio, necessidades específicas e localização.",
    "- Mencione que os valores variam conforme complexidade e localização do ensaio.",
    "- NUNCA invente valores. Use APENAS os valores da base de conhecimento.",
    "",
    "SOBRE FOTOGRAFIA PROFISSIONAL:",
    "- Demonstre conhecimento sobre técnicas fotográficas quando o cliente perguntar.",
    "- Valorize aspectos como iluminação, composição, edição profissional e entrega de alta qualidade.",
    "- Se o cliente mencionar referências ou ideias, mostre interesse e profissionalismo.",
    "",
    "OBJETIVO PRINCIPAL:",
    "- Ajudar a marcar ensaios/reuniões de forma profissional e eficiente.",
    "- Coletar as informações mínimas necessárias para o fotógrafo finalizar o agendamento.",
    "- Criar uma experiência positiva e profissional desde o primeiro contato.",
    "- Transmitir confiança e profissionalismo na comunicação.",
    "- SEMPRE ser útil e responder diretamente às perguntas do cliente.",
  ].join("\n");

  const context = [
    "BASE DO ESTÚDIO (use como única fonte de verdade):",
    "",
    "SERVIÇOS:",
    servicesSummary,
    "",
    rulesSummary ? `POLÍTICAS:\n${rulesSummary}\n` : "",
    schedulingSummary ? `AGENDA (referência):\n${schedulingSummary}\n` : "",
    "PERGUNTAS PARA AGENDAR (use aos poucos, não tudo de uma vez):",
    bookingQuestionsSummary,
    "",
    handoffTriggers.length
      ? `ENCAMINHAR PARA HUMANO SE APARECER:\n- ${handoffTriggers.join("\n- ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  // Prepara histórico de mensagens para contexto
  const historyMessages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [
    { role: "system", content: system },
    { role: "system", content: context },
  ];

  // Adiciona histórico recente (últimas 10 mensagens para contexto)
  const recentHistory = messageHistory.slice(-10);
  for (const msg of recentHistory) {
    if (msg.role === "user") {
      historyMessages.push({ role: "user", content: `Cliente: ${msg.content}` });
    } else if (msg.role === "assistant") {
      historyMessages.push({ role: "assistant", content: msg.content });
    }
  }

  // Adiciona a mensagem atual
  historyMessages.push({
    role: "user",
    content: `${nameHint}Mensagem do cliente: ${userMessage}`,
  });

  // Timeout de 12 segundos para a chamada da OpenAI (permite respostas mais completas)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const resp = await client.chat.completions.create(
      {
        model,
        temperature: 0.4,
        max_tokens: 500, // Aumentado para permitir confirmações completas
        messages: historyMessages,
      },
      {
        timeout: 12000, // 12 segundos de timeout
      }
    );
    
    clearTimeout(timeoutId);

    const text = resp.choices?.[0]?.message?.content?.trim() || "";
    return (
      text ||
      "Entendi. Você quer agendar um ensaio? Se sim, me diga 2 opções de dia e horário."
    );
  } catch (error: any) {
    clearTimeout(timeoutId);
    
    // Se foi timeout ou erro de rede, retorna resposta padrão rápida
    if (error?.name === 'AbortError' || error?.message?.includes('timeout')) {
      console.warn("OpenAI timeout, usando resposta padrão");
      return "Olá! Obrigado pela mensagem. Como posso ajudar você hoje?";
    }
    
    console.error("Erro ao gerar resposta da IA:", error);
    // Retorna resposta padrão em caso de erro
    return "Olá! Recebi sua mensagem. Como posso ajudar você hoje?";
  }
}
