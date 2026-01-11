import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '../auth/[...nextauth]/route'
import { notifyPaymentCreated, notifyPaymentUpdated, createNotificationForAdmins } from '@/lib/notifications'

export async function GET() {
  try {
    const payments = await prisma.payments.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(payments)
  } catch (error: any) {
    console.error('Erro ao buscar pagamentos:', error)

    return NextResponse.json(
      {
        message: 'Erro interno ao buscar pagamentos.',
        error: error.message,
        stack: error.stack,
      },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user?.email) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      )
    }

    // Verificar se o usuário é admin
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { role: true },
    })

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { userId, amount, method, status } = body

    // Validações
    if (!userId || !amount || !method || !status) {
      return NextResponse.json(
        { error: 'Campos obrigatórios não preenchidos' },
        { status: 400 }
      )
    }

    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json(
        { error: 'Valor inválido' },
        { status: 400 }
      )
    }

    const parsedUserId = parseInt(userId)
    if (isNaN(parsedUserId)) {
      return NextResponse.json(
        { error: 'ID de usuário inválido' },
        { status: 400 }
      )
    }

    // Verificar se o usuário existe
    const targetUser = await prisma.user.findUnique({
      where: { id: parsedUserId },
    })

    if (!targetUser) {
      return NextResponse.json(
        { error: 'Usuário não encontrado' },
        { status: 404 }
      )
    }

    // Validar status
    const validStatuses = ['pendente', 'em andamento', 'concluida', 'pago', 'cancelado']
    if (!validStatuses.includes(status.toLowerCase())) {
      return NextResponse.json(
        { error: 'Status inválido' },
        { status: 400 }
      )
    }

    // Criar pagamento
    const payment = await prisma.payments.create({
      data: {
        userId: parsedUserId,
        amount: parsedAmount,
        method: method.toLowerCase(),
        status: status.toLowerCase(),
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
    })

    // Criar notificação para o usuário do pagamento
    try {
      const notification = await notifyPaymentCreated({
        id: payment.id,
        amount: payment.amount,
        userId: payment.userId,
        method: payment.method,
      })
      console.log('Notificação de pagamento criada:', notification)
    } catch (notificationError) {
      console.error('Erro ao criar notificação de pagamento:', notificationError)
      // Não falha a criação do pagamento se a notificação falhar
    }

    // Criar notificação para todos os admins sobre o novo pagamento
    try {
      const formatCurrency = (value: number) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

      await createNotificationForAdmins(
        'Novo Pagamento Registrado',
        `Um novo pagamento de ${formatCurrency(payment.amount)} foi registrado para ${payment.user.name} (Método: ${payment.method})`
      )
    } catch (adminNotificationError) {
      console.error('Erro ao criar notificação para admins:', adminNotificationError)
    }

    return NextResponse.json(payment, { status: 201 })
  } catch (error: any) {
    console.error('Erro ao criar pagamento:', error)
    return NextResponse.json(
      { error: 'Erro ao criar pagamento' },
      { status: 500 }
    )
  }
}
