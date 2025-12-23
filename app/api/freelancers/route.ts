import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

export async function GET() {
    try {
        const prestadores = await prisma.prestador.findMany({
            include: { user: true },
        });

        return NextResponse.json(prestadores);
    } catch (error) {
        console.error('GET ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao carregar freelancers.' },
            { status: 500 }
        );
    }
}

// /freelancers/route.ts (Versão CORRIGIDA)

export async function POST(req: Request) {
    try {
        const data = await req.json();
        const { name, email, password, cpf, cnpj, equipamento } = data; // 1. cria o usuário (OK: Cria email/password/role)

        // Hash da senha antes de salvar
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: 'PRESTADOR',
            },
        }); // 2. cria o prestador (OK: Agora só precisa dos campos complementares)

        const prestador = await prisma.prestador.create({
            data: {
                cpf,
                cnpj,
                equipamento,
                userId: user.id, // Liga ao usuário recém-criado
            },
            include: { user: true },
        });

        return NextResponse.json(prestador, { status: 201 });
    } catch (error) {
        console.error('POST ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao criar freelancer.' },
            { status: 500 }
        );
    }
}
