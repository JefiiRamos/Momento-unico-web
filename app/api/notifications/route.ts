import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// GET - Listar todas notificações do usuário logado
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    // Busca o usuário pelo email
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const unreadOnly = searchParams.get('unread') === 'true';

    // Se for apenas para contar não lidas
    if (unreadOnly) {
      const count = await prisma.notificationClient.count({
        where: { 
          userId: user.id,
          read: false,
        },
      });
      return NextResponse.json({ count });
    }

    const notifications = await prisma.notificationClient.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    // Remove duplicatas baseado no ID (caso haja duplicatas no banco)
    const uniqueNotifications = notifications.filter(
      (notification, index, self) =>
        index === self.findIndex((n) => n.id === notification.id)
    );

    return NextResponse.json(uniqueNotifications);
  } catch (error) {
    console.error("Erro GET /notifications:", error);
    return NextResponse.json(
      { error: "Erro ao carregar notificações." },
      { status: 500 }
    );
  }
}
