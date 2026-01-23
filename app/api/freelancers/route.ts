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
        const { name, email, password, cpf, cnpj, equipamento, especialidade } = data;

        // Validação de campos obrigatórios
        if (!name || !email || !password || !cpf) {
            return NextResponse.json(
                { error: 'Campos obrigatórios não preenchidos: Nome, Email, Senha e CPF são obrigatórios.' },
                { status: 400 }
            );
        }

        // Validação de email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { error: 'Email inválido. Por favor, insira um email válido.' },
                { status: 400 }
            );
        }

        // Validação de senha
        if (password.length < 6) {
            return NextResponse.json(
                { error: 'A senha deve ter no mínimo 6 caracteres.' },
                { status: 400 }
            );
        }

        // Verificar se o email já existe
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: 'Este email já está cadastrado. Por favor, use outro email.' },
                { status: 409 }
            );
        }

        // Hash da senha antes de salvar
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: 'PRESTADOR',
            },
        });

        const prestador = await prisma.prestador.create({
            data: {
                cpf,
                cnpj: cnpj || null,
                equipamento: equipamento || null,
                especialidade: especialidade || null,
                userId: user.id,
            },
            include: { user: true },
        });

        return NextResponse.json(prestador, { status: 201 });
    } catch (error: any) {
        console.error('POST ERROR:', error);
        
        // Tratamento de erros específicos do Prisma
        if (error.code === 'P2002') {
            const field = error.meta?.target?.[0] || 'campo';
            return NextResponse.json(
                { error: `Este ${field} já está cadastrado no sistema.` },
                { status: 409 }
            );
        }

        if (error.code === 'P2003') {
            return NextResponse.json(
                { error: 'Erro de referência: dados relacionados não encontrados.' },
                { status: 400 }
            );
        }

        // Erro genérico
        return NextResponse.json(
            { error: error.message || 'Erro ao criar freelancer. Tente novamente mais tarde.' },
            { status: 500 }
        );
    }
}
