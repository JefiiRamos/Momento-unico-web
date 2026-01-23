import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";

/**
 * Normaliza o chatId para garantir formato consistente
 * Preserva @c.us, @g.us, @lid, @Lid - mesma lógica do frontend getChatKey
 */
function normalizeChatId(chatId: string): string {
  if (!chatId) return "";
  
  const trimmed = String(chatId).trim();
  
  // Se já tem @, retorna como está (pode ser @c.us, @g.us, @lid, @Lid, etc.)
  if (trimmed.includes('@')) {
    return trimmed;
  }
  
  // Se não tem @, adiciona @c.us (assumindo chat individual)
  return `${trimmed}@c.us`;
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const chatIdRaw = searchParams.get("chatId");

  if (!chatIdRaw) {
    return NextResponse.json({ error: "chatId é obrigatório" }, { status: 400 });
  }

  const chatId = normalizeChatId(chatIdRaw);
  
  // Tenta buscar com o chatId normalizado
  let settings = await prisma.whatsAppChatSettings.findUnique({
    where: { chatId },
  });
  
  // Se não encontrou, tenta com o formato original também
  if (!settings && chatIdRaw !== chatId) {
    settings = await prisma.whatsAppChatSettings.findUnique({
      where: { chatId: chatIdRaw },
    });
  }

  return NextResponse.json({ 
    ok: true, 
    aiEnabled: settings?.aiEnabled ?? false,
    chatId: settings?.chatId || chatId,
  });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { chatId: chatIdRaw, enabled } = await req.json();

  if (!chatIdRaw || typeof enabled !== "boolean") {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const chatId = normalizeChatId(chatIdRaw);
  
  console.log(`💾 Salvando configuração IA: chatId=${chatId}, enabled=${enabled}`);

  const settings = await prisma.whatsAppChatSettings.upsert({
    where: { chatId },
    update: { aiEnabled: enabled },
    create: { chatId, aiEnabled: enabled },
  });

  console.log(`✅ Configuração IA salva:`, settings);

  return NextResponse.json({ ok: true, settings });
}
