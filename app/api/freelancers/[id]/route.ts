import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string } >}
) {
   try {
        const { id } = await params;

        if (!id || isNaN(Number(id))) {
            return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
        }

        const numericId = Number(id);
        const body = await req.json();

        const prestador = await prisma.prestador.findUnique({
            where: { id: numericId },
            include: { user: true },
        });

        if (!prestador) {
            return NextResponse.json(
                { error: 'Freelancer não encontrado' },
                { status: 404 }
            );
        }

        // Separar campos do User dos campos do Prestador
        const { name, email, password, cpf, cnpj, equipamento, especialidade, active } = body;
        
        // Validação de email se fornecido
        if (email !== undefined) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return NextResponse.json(
                    { error: 'Email inválido. Por favor, insira um email válido.' },
                    { status: 400 }
                );
            }

            // Verificar se o email já existe em outro usuário
            const existingUser = await prisma.user.findUnique({
                where: { email },
            });

            if (existingUser && existingUser.id !== prestador.userId) {
                return NextResponse.json(
                    { error: 'Este email já está cadastrado para outro usuário. Por favor, use outro email.' },
                    { status: 409 }
                );
            }
        }

        // Validação de senha se fornecida
        if (password !== undefined && password !== null && password !== '' && password.length < 6) {
            return NextResponse.json(
                { error: 'A senha deve ter no mínimo 6 caracteres.' },
                { status: 400 }
            );
        }
        
        // Preparar dados do User
        const userData: any = {};
        if (name !== undefined) userData.name = name;
        if (email !== undefined) userData.email = email;
        if (password !== undefined && password !== null && password !== '') {
            // Hash da senha se fornecida
            userData.password = await bcrypt.hash(password, 10);
        }

        // Preparar dados do Prestador
        const prestadorData: any = {};
        if (cpf !== undefined) prestadorData.cpf = cpf;
        if (cnpj !== undefined) prestadorData.cnpj = cnpj;
        if (equipamento !== undefined) prestadorData.equipamento = equipamento;
        if (especialidade !== undefined) prestadorData.especialidade = especialidade || null;
        if (active !== undefined) prestadorData.active = active;

        // Atualizar User e Prestador em uma transação
        const updated = await prisma.$transaction(async (tx) => {
            // Atualizar User se houver dados para atualizar
            if (Object.keys(userData).length > 0) {
                await tx.user.update({
                    where: { id: prestador.userId },
                    data: userData,
                });
            }

            // Atualizar Prestador se houver dados para atualizar
            if (Object.keys(prestadorData).length > 0) {
                await tx.prestador.update({
                    where: { id: numericId },
                    data: prestadorData,
                });
            }

            // Retornar o prestador atualizado com o user
            return await tx.prestador.findUnique({
                where: { id: numericId },
                include: { user: true },
            });
        });

        return NextResponse.json(updated, { status: 200 });
    } catch (error: any) {
        console.error('Erro ao atualizar freelancer:', error);
        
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

        if (error.code === 'P2025') {
            return NextResponse.json(
                { error: 'Freelancer não encontrado.' },
                { status: 404 }
            );
        }

        // Erro genérico
        return NextResponse.json(
            { error: error.message || 'Erro ao atualizar freelancer. Tente novamente mais tarde.' },
            { status: 500 }
        );
    }
}