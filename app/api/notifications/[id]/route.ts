import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// PATCH - Marcar notificação como lida/não lida
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const notificationId = parseInt(id);

    if (isNaN(notificationId)) {
      return NextResponse.json(
        { error: "ID inválido" },
        { status: 400 }
      );
    }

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

    const body = await req.json();
    const { read } = body;

    // Verificar se a notificação pertence ao usuário
    const notification = await prisma.notificationClient.findFirst({
      where: {
        id: notificationId,
        userId: user.id,
      },
    });

    if (!notification) {
      return NextResponse.json(
        { error: "Notificação não encontrada" },
        { status: 404 }
      );
    }

    // Atualizar notificação
    const updatedNotification = await prisma.notificationClient.update({
      where: { id: notificationId },
      data: { read: read ?? true },
    });

    return NextResponse.json(updatedNotification);
  } catch (error) {
    console.error("Erro PATCH /notifications/[id]:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar notificação." },
      { status: 500 }
    );
  }
}
