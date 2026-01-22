import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// POST - Criar novo ticket de suporte (cliente)
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    // Buscar o usuário
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Usuário não encontrado' },
        { status: 404 }
      );
    }

    // Verificar se é um cliente
    if (user.role !== 'CLIENTE') {
      return NextResponse.json(
        { error: 'Apenas clientes podem criar tickets de suporte' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { category, subject, message } = body;

    // Validação
    if (!category || !subject || !message) {
      return NextResponse.json(
        { error: 'Todos os campos são obrigatórios' },
        { status: 400 }
      );
    }

    if (subject.trim().length < 3) {
      return NextResponse.json(
        { error: 'Assunto deve ter pelo menos 3 caracteres' },
        { status: 400 }
      );
    }

    if (message.trim().length < 10) {
      return NextResponse.json(
        { error: 'Mensagem deve ter pelo menos 10 caracteres' },
        { status: 400 }
      );
    }

    // Criar ticket
    // Acessa o modelo SupportTicket usando type assertion
    // Em produção, garante que o modelo seja acessado corretamente
    const prismaClient = prisma as any;
    
    // Verifica se o modelo existe
    if (!prismaClient.supportTicket) {
      console.error('Prisma client não possui o modelo supportTicket.');
      console.error('Modelos disponíveis:', Object.keys(prismaClient).filter(key => !key.startsWith('$')));
      return NextResponse.json(
        { error: 'Erro de configuração do banco de dados. Contate o suporte técnico.' },
        { status: 500 }
      );
    }

    const ticket = await prismaClient.supportTicket.create({
      data: {
        userId: user.id,
        category: category.trim(),
        subject: subject.trim(),
        message: message.trim(),
        status: 'ABERTO',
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

    return NextResponse.json(
      {
        id: ticket.id,
        category: ticket.category,
        subject: ticket.subject,
        message: ticket.message,
        status: ticket.status,
        createdAt: ticket.createdAt,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/support/tickets ERROR:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      meta: error.meta,
      stack: error.stack,
    });
    
    // Verificar se é erro do Prisma
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Já existe um ticket com essas informações' },
        { status: 400 }
      );
    }
    
    if (error.code === 'P2003') {
      return NextResponse.json(
        { error: 'Erro de referência no banco de dados' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        error: error.message || 'Erro ao criar ticket de suporte',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

// GET - Listar tickets (admin vê todos, cliente vê apenas os seus)
export async function GET(req: Request) {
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

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status'); // Filtro opcional por status

    // Admin vê todos os tickets, cliente vê apenas os seus
    const where: any = user.role === 'ADMIN' ? {} : { userId: user.id };
    
    if (status) {
      where.status = status;
    }

    // Acessa o modelo SupportTicket usando type assertion
    // Em produção, garante que o modelo seja acessado corretamente
    const prismaClient = prisma as any;
    
    // Verifica se o modelo existe
    if (!prismaClient.supportTicket) {
      console.error('Prisma client não possui o modelo supportTicket.');
      console.error('Modelos disponíveis:', Object.keys(prismaClient).filter(key => !key.startsWith('$')));
      return NextResponse.json(
        { error: 'Erro de configuração do banco de dados. Contate o suporte técnico.', tickets: [] },
        { status: 500 }
      );
    }

    const tickets = await prismaClient.supportTicket.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ tickets }, { status: 200 });
  } catch (error: any) {
    console.error('GET /api/support/tickets ERROR:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      meta: error.meta,
      stack: error.stack,
    });
    
    return NextResponse.json(
      { 
        error: error.message || 'Erro ao buscar tickets',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
