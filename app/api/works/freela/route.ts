// app/api/works/freela/route.ts
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const email = session.user.email;

        // ⚠️ Usando query RAW com parâmetros (seguro)
        const works = await prisma.$queryRaw<any[]>`
            SELECT
                w.id,
                w.title,
                w.client,
                w.dueDate,
                w.urgency,
                w.difficulty,
                w.status,
                w.details,
                w.technicalDescription,
                w.observation,
                w.description,
                w.createdAt,
                w.userId,
                w.freelancerId,
                c.id    AS clientUserId,
                c.name  AS clientUserName,
                c.email AS clientUserEmail
            FROM Work w
            INNER JOIN Prestador p
                ON w.freelancerId = p.id
            INNER JOIN User fu
                ON fu.id = p.userId          -- usuário FREELANCER (logado)
            LEFT JOIN User c
                ON c.id = w.userId           -- usuário CLIENTE (quem criou o job)
            WHERE fu.email = ${email}
            ORDER BY w.createdAt DESC
        `;

        return NextResponse.json(works, { status: 200 });
    } catch (err) {
        console.error('WORKS FREELA ERROR:', err);
        return NextResponse.json(
            { error: 'Erro ao buscar trabalhos do freelancer' },
            { status: 500 }
        );
    }
}
