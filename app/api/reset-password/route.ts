import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// POST - Redefinir senha com token
export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { token, newPassword } = body;

        if (!token || !newPassword) {
            return NextResponse.json(
                { error: 'Token e nova senha são obrigatórios' },
                { status: 400 }
            );
        }

        // Validar senha forte
        if (newPassword.length < 8) {
            return NextResponse.json(
                { error: 'A senha deve ter no mínimo 8 caracteres' },
                { status: 400 }
            );
        }

        // Verifica se tem pelo menos uma letra maiúscula
        if (!/[A-Z]/.test(newPassword)) {
            return NextResponse.json(
                { error: 'A senha deve conter pelo menos uma letra maiúscula' },
                { status: 400 }
            );
        }

        // Verifica se tem pelo menos um número
        if (!/[0-9]/.test(newPassword)) {
            return NextResponse.json(
                { error: 'A senha deve conter pelo menos um número' },
                { status: 400 }
            );
        }

        // Verifica se tem pelo menos um caractere especial
        if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword)) {
            return NextResponse.json(
                { error: 'A senha deve conter pelo menos um caractere especial (!@#$%^&* etc.)' },
                { status: 400 }
            );
        }

        // Verificar e decodificar token
        const jwtSecret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
        if (!jwtSecret) {
            return NextResponse.json(
                { error: 'Erro de configuração do servidor' },
                { status: 500 }
            );
        }

        let decoded: any;
        try {
            decoded = jwt.verify(token, jwtSecret);
        } catch (error) {
            return NextResponse.json(
                { error: 'Token inválido ou expirado' },
                { status: 400 }
            );
        }

        // Verificar se é um token de reset de senha
        if (decoded.type !== 'password-reset') {
            return NextResponse.json(
                { error: 'Token inválido' },
                { status: 400 }
            );
        }

        // Buscar usuário
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        // Hash da nova senha
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Atualizar senha
        await prisma.user.update({
            where: { id: user.id },
            data: { password: hashedPassword },
        });

        return NextResponse.json(
            { 
                success: true, 
                message: 'Senha redefinida com sucesso!' 
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao redefinir senha:', error);
        return NextResponse.json(
            { error: 'Erro ao processar solicitação' },
            { status: 500 }
        );
    }
}
