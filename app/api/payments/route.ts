import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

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
