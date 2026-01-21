import OpenAI from "openai";

// ✅ Evita alias no JSON (reduz chance de "Cannot find module")
// Se seu arquivo estiver mesmo em: momento-unico-web/lib/ai/photography_knowledge-pt-BR.json
import knowledge from "./ai/photography_knowledge-pt-BR.json";

type GenerateAiReplyArgs = {
  chatId: string;
  userMessage: string;
  contactName?: string;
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
  userMessage,
  contactName,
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
    `Você é um atendente via WhatsApp do estúdio de fotografia "${brandName}" em ${city}.`,
    `Seu tom: ${tone}.`,
    "",
    "REGRAS OBRIGATÓRIAS:",
    "- Responda em PT-BR.",
    "- Seja curto e direto (1 a 4 frases).",
    "- Nunca invente: preços, disponibilidade, endereço, prazos ou políticas. Use SOMENTE a base fornecida.",
    "- Se faltar dado para agendar, faça 1 ou 2 perguntas objetivas por vez (não faça questionário gigante).",
    "- Quando o cliente quiser agendar, peça sempre 2 opções de dia/horário.",
    "- Se houver pedido sensível/complexo (negociação, reclamação, reembolso, urgência para amanhã), encaminhe para um humano.",
    "- Não peça dados sensíveis desnecessários; no máximo nome e informações do ensaio.",
    "",
    "QUANDO O CLIENTE PEDIR PREÇO:",
    "- Ofereça um resumo dos serviços/pacotes e diga que confirma valores finais após entender o tipo de ensaio e necessidades.",
    "",
    "OBJETIVO PRINCIPAL:",
    "- Ajudar a marcar ensaios/reuniões e coletar as informações mínimas para o admin/fotógrafo finalizar.",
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

  const resp = await client.chat.completions.create({
    model,
    temperature: 0.4,
    messages: [
      { role: "system", content: system },
      { role: "system", content: context },
      {
        role: "user",
        content: `${nameHint}Mensagem do cliente: ${userMessage}`,
      },
    ],
  });

  const text = resp.choices?.[0]?.message?.content?.trim() || "";
  return (
    text ||
    "Entendi. Você quer agendar um ensaio? Se sim, me diga 2 opções de dia e horário."
  );
}
