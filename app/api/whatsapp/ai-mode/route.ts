import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { chatId, enabled } = await req.json();

  if (!chatId || typeof enabled !== "boolean") {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const settings = await prisma.whatsAppChatSettings.upsert({
    where: { chatId },
    update: { aiEnabled: enabled },
    create: { chatId, aiEnabled: enabled },
  });

  return NextResponse.json({ ok: true, settings });
}
