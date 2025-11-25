import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// NOTA: Esta é uma função de exemplo. Você deve substituí-la
// pela sua lógica real de autenticação para obter o ID do usuário logado.
async function getAuthenticatedUserId(): Promise<number | null> {
  // Exemplo: se você tivesse um usuário admin fixo com ID 1
  return 1;
  // Em um app real, você pegaria isso de uma sessão (NextAuth.js, Clerk, etc.)
}

// GET - Listar todas notificações
export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const notifications = await prisma.notificationClient.findMany({
      where: { userId: userId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(notifications);
  } catch (error) {
    console.error("Erro GET /notifications:", error);
    return NextResponse.json(
      { error: "Erro ao carregar notificações." },
      { status: 500 }
    );
  }
}
