import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// GET - Listar solicitações do cliente logado ou todas para admin
export async function GET(req: NextRequest) {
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

    // Se for admin, retorna todas as solicitações
    if (user.role === 'ADMIN') {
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

      const requests = await prismaClient.serviceRequest.findMany({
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
        orderBy: {
          createdAt: 'desc',
        },
      });

      return NextResponse.json({ requests }, { status: 200 });
    }

    // Se for cliente, retorna apenas suas solicitações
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

    const requests = await prismaClient.serviceRequest.findMany({
      where: {
        userId: user.id,
      },
      include: {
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
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ requests }, { status: 200 });
  } catch (error: any) {
    console.error('Erro ao buscar solicitações:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar solicitações' },
      { status: 500 }
    );
  }
}

// POST - Criar nova solicitação (apenas clientes)
export async function POST(req: NextRequest) {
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

    // Apenas clientes podem criar solicitações
    if (user.role !== 'CLIENTE') {
      return NextResponse.json(
        { error: 'Apenas clientes podem criar solicitações' },
        { status: 403 }
      );
    }

    const data = await req.json();

    if (!data.title || !data.title.trim()) {
      return NextResponse.json(
        { error: 'Título é obrigatório' },
        { status: 400 }
      );
    }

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

    const request = await prismaClient.serviceRequest.create({
      data: {
        title: data.title,
        description: data.description || null,
        location: data.location || null,
        userId: user.id,
        status: 'PENDENTE',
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

    return NextResponse.json({ request }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar solicitação:', error);
    return NextResponse.json(
      { error: 'Erro ao criar solicitação' },
      { status: 500 }
    );
  }
}
