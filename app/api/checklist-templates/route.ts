import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// GET - Lista todos os modelos de checklist (apenas para admins)
export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { role: true },
    });

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Apenas administradores podem listar modelos de checklist.' },
        { status: 403 }
      );
    }

    const prismaClient = prisma as any;

    if (!prismaClient.checklistTemplate) {
      console.error('Prisma client não possui o modelo checklistTemplate.');
      console.error(
        'Modelos disponíveis:',
        Object.keys(prismaClient).filter((key) => !key.startsWith('$'))
      );
      return NextResponse.json(
        {
          error:
            'Erro de configuração do banco de dados. Execute: npx prisma generate',
        },
        { status: 500 }
      );
    }

    const templates = await prismaClient.checklistTemplate.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ templates }, { status: 200 });
  } catch (error: any) {
    console.error('Erro ao buscar modelos de checklist:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar modelos de checklist.' },
      { status: 500 }
    );
  }
}

// POST - Cria um novo modelo de checklist (apenas para admins)
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { role: true },
    });

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Apenas administradores podem criar modelos de checklist.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { name, items } = body as {
      name?: string;
      items?: { text: string; order?: number }[];
    };

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Nome do modelo é obrigatório.' },
        { status: 400 }
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Informe ao menos um item de checklist para salvar o modelo.' },
        { status: 400 }
      );
    }

    const normalizedItems = items
      .filter((item) => item.text && item.text.trim())
      .map((item, index) => ({
        text: item.text.trim(),
        order: typeof item.order === 'number' ? item.order : index,
      }));

    if (normalizedItems.length === 0) {
      return NextResponse.json(
        { error: 'O modelo deve conter ao menos um item válido.' },
        { status: 400 }
      );
    }

    const prismaClient = prisma as any;

    if (!prismaClient.checklistTemplate) {
      console.error('Prisma client não possui o modelo checklistTemplate.');
      console.error(
        'Modelos disponíveis:',
        Object.keys(prismaClient).filter((key) => !key.startsWith('$'))
      );
      return NextResponse.json(
        {
          error:
            'Erro de configuração do banco de dados. Execute: npx prisma generate',
        },
        { status: 500 }
      );
    }

    const template = await prismaClient.checklistTemplate.create({
      data: {
        name: name.trim(),
        items: normalizedItems,
      },
    });

    return NextResponse.json({ template }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar modelo de checklist:', error);
    return NextResponse.json(
      { error: 'Erro ao criar modelo de checklist.' },
      { status: 500 }
    );
  }
}

