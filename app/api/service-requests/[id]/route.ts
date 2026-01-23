import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// PUT - Aceitar ou rejeitar solicitação (apenas admin)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    // Apenas admin pode aceitar/rejeitar solicitações
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Apenas administradores podem processar solicitações' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const requestId = parseInt(id);
    const data = await req.json();
    const { action, ...workData } = data; // action: 'accept' ou 'reject'

    const prismaClient = prisma as any;
    
    // Verifica se o modelo existe
    if (!prismaClient.serviceRequest) {
      console.error('Prisma client não possui o modelo serviceRequest.');
      console.error('Modelos disponíveis:', Object.keys(prismaClient).filter(key => !key.startsWith('$')));
      return NextResponse.json(
        { error: 'Erro de configuração do banco de dados. Execute: npx prisma generate' },
        { status: 500 }
      );
    }

    // Busca a solicitação
    const serviceRequest = await prismaClient.serviceRequest.findUnique({
      where: { id: requestId },
      include: {
        user: true,
      },
    });

    if (!serviceRequest) {
      return NextResponse.json(
        { error: 'Solicitação não encontrada' },
        { status: 404 }
      );
    }

    if (action === 'reject') {
      // Rejeita a solicitação
      const updatedRequest = await prisma.serviceRequest.update({
        where: { id: requestId },
        data: {
          status: 'REJEITADA',
          processedBy: user.id,
          processedAt: new Date(),
        },
      });

      return NextResponse.json({ request: updatedRequest }, { status: 200 });
    }

    if (action === 'accept') {
      // Validação dos campos obrigatórios para criar o trabalho
      if (!workData.title || !workData.location) {
        return NextResponse.json(
          { error: 'Título e localização são obrigatórios para aceitar a solicitação' },
          { status: 400 }
        );
      }

      // Cria o trabalho a partir da solicitação
      const work = await prisma.work.create({
        data: {
          title: workData.title || serviceRequest.title,
          client: serviceRequest.user.name || 'Cliente Desconhecido',
          dueDate: workData.dueDate || '01/01/2000',
          urgency: workData.urgency || 'Média',
          difficulty: workData.difficulty || 'Média',
          status: 'ABERTA',
          details: workData.details || serviceRequest.description || null,
          technicalDescription: workData.technicalDescription || null,
          observation: workData.observation || null,
          description: serviceRequest.description || null,
          location: workData.location || serviceRequest.location || null,
          userId: serviceRequest.userId,
          freelancerId: workData.freelancerId ? Number(workData.freelancerId) : null,
        },
      });
      
      // Atualiza a solicitação com o workId ANTES de atualizar o status
      // Isso garante que a relação seja estabelecida corretamente

      // Atualiza a solicitação como aceita e vincula ao trabalho
      const updatedRequest = await prismaClient.serviceRequest.update({
        where: { id: requestId },
        data: {
          status: 'ACEITA',
          processedBy: user.id,
          processedAt: new Date(),
          workId: work.id, // Vincula o trabalho criado
          urgency: workData.urgency || null,
          difficulty: workData.difficulty || null,
          dueDate: workData.dueDate || null,
          technicalDescription: workData.technicalDescription || null,
          observation: workData.observation || null,
          freelancerId: workData.freelancerId ? Number(workData.freelancerId) : null,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          freelancer: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          work: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
        },
      });

      // Cria notificação para o cliente
      await prisma.notificationClient.create({
        data: {
          userId: serviceRequest.userId,
          title: 'Solicitação Aceita',
          message: `Sua solicitação "${serviceRequest.title}" foi aceita e um trabalho foi criado.`,
        },
      });

      return NextResponse.json({ request: updatedRequest, work }, { status: 200 });
    }

    return NextResponse.json(
      { error: 'Ação inválida. Use "accept" ou "reject"' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Erro ao processar solicitação:', error);
    return NextResponse.json(
      { error: 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

// DELETE - Deletar solicitação (apenas o próprio cliente ou admin)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    const { id } = await params;
    const requestId = parseInt(id);

    const prismaClient = prisma as any;
    
    // Verifica se o modelo existe
    if (!prismaClient.serviceRequest) {
      console.error('Prisma client não possui o modelo serviceRequest.');
      console.error('Modelos disponíveis:', Object.keys(prismaClient).filter(key => !key.startsWith('$')));
      return NextResponse.json(
        { error: 'Erro de configuração do banco de dados. Execute: npx prisma generate' },
        { status: 500 }
      );
    }

    // Busca a solicitação
    const serviceRequest = await prismaClient.serviceRequest.findUnique({
      where: { id: requestId },
    });

    if (!serviceRequest) {
      return NextResponse.json(
        { error: 'Solicitação não encontrada' },
        { status: 404 }
      );
    }

    // Apenas o próprio cliente ou admin pode deletar
    if (user.role !== 'ADMIN' && serviceRequest.userId !== user.id) {
      return NextResponse.json(
        { error: 'Você não tem permissão para deletar esta solicitação' },
        { status: 403 }
      );
    }

    // Não permite deletar se já foi aceita
    if (serviceRequest.status === 'ACEITA') {
      return NextResponse.json(
        { error: 'Não é possível deletar uma solicitação que já foi aceita' },
        { status: 400 }
      );
    }

    await prismaClient.serviceRequest.delete({
      where: { id: requestId },
    });

    return NextResponse.json({ message: 'Solicitação deletada com sucesso' }, { status: 200 });
  } catch (error: any) {
    console.error('Erro ao deletar solicitação:', error);
    return NextResponse.json(
      { error: 'Erro ao deletar solicitação' },
      { status: 500 }
    );
  }
}
