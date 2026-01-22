import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// PUT - Responder ticket (apenas admin)
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Usuário não encontrado' },
        { status: 404 }
      );
    }

    // Apenas admin pode responder
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Apenas administradores podem responder tickets' },
        { status: 403 }
      );
    }

    const ticketId = parseInt(params.id);
    if (isNaN(ticketId)) {
      return NextResponse.json(
        { error: 'ID do ticket inválido' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { reply, status: newStatus } = body;

    if (!reply || reply.trim().length < 5) {
      return NextResponse.json(
        { error: 'Resposta deve ter pelo menos 5 caracteres' },
        { status: 400 }
      );
    }

    // Buscar ticket
    // Acessa o modelo SupportTicket usando type assertion
    const prismaClient = prisma as any;
    
    if (!prismaClient.supportTicket) {
      console.error('Prisma client não possui o modelo supportTicket. Verifique se o Prisma foi regenerado.');
      return NextResponse.json(
        { error: 'Erro de configuração do banco de dados. Contate o suporte técnico.' },
        { status: 500 }
      );
    }

    const ticket = await prismaClient.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { error: 'Ticket não encontrado' },
        { status: 404 }
      );
    }

    // Verificar se já existe uma notificação recente para este ticket (evita duplicatas)
    const recentNotification = await prisma.notificationClient.findFirst({
      where: {
        userId: ticket.userId,
        title: 'Resposta ao seu ticket de suporte',
        message: {
          contains: ticket.subject,
        },
        createdAt: {
          gte: new Date(Date.now() - 60000), // Últimos 60 segundos
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Atualizar ticket com resposta
    // Acessa o modelo SupportTicket usando type assertion
    const updatedTicket = await prismaClient.supportTicket.update({
      where: { id: ticketId },
      data: {
        adminReply: reply.trim(),
        repliedBy: user.id,
        repliedAt: new Date(),
        status: (newStatus || 'RESPONDIDO') as 'ABERTO' | 'EM_ANDAMENTO' | 'RESPONDIDO' | 'FECHADO',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Criar notificação para o cliente apenas se não houver uma recente
    if (!recentNotification) {
      await prisma.notificationClient.create({
        data: {
          userId: ticket.userId,
          title: 'Resposta ao seu ticket de suporte',
          message: `Sua solicitação "${ticket.subject}" foi respondida. Clique para ver a resposta.`,
        },
      });
    }

    return NextResponse.json(
      {
        id: updatedTicket.id,
        category: updatedTicket.category,
        subject: updatedTicket.subject,
        message: updatedTicket.message,
        adminReply: updatedTicket.adminReply,
        status: updatedTicket.status,
        repliedAt: updatedTicket.repliedAt,
        createdAt: updatedTicket.createdAt,
        user: updatedTicket.user,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('PUT /api/support/tickets/[id]/reply ERROR:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao responder ticket' },
      { status: 500 }
    );
  }
}
