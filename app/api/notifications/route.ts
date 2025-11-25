import { NextResponse } from "next/server";

// 🔹 Dados falsos (mock)
let notifications = [
  {
    id: "1",
    title: "Bem-vindo!",
    message: "Sua conta foi criada com sucesso.",
    userId: "123",
    createdAt: new Date(),
  },
  {
    id: "2",
    title: "Atualização",
    message: "Seu perfil foi atualizado.",
    userId: "123",
    createdAt: new Date(),
  },
];

// GET - Listar todas notificações
export async function GET() {
  try {
    return NextResponse.json(notifications);
  } catch (error) {
    console.error("Erro GET /notifications:", error);
    return NextResponse.json(
      { error: "Erro ao carregar notificações." },
      { status: 500 }
    );
  }
}

// POST - Criar notificação
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { title, message, userId } = body;

    if (!title || !message || !userId) {
      return NextResponse.json(
        { error: "Campos obrigatórios faltando." },
        { status: 400 }
      );
    }

    const newNotification = {
      id: String(Date.now()),
      title,
      message,
      userId,
      createdAt: new Date(),
    };

    // Salva em memória
    notifications.unshift(newNotification);

    return NextResponse.json(newNotification);
  } catch (error) {
    console.error("Erro POST /notifications:", error);
    return NextResponse.json(
      { error: "Erro ao criar notificação." },
      { status: 500 }
    );
  }
}
