import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { sendPasswordResetEmail } from '@/lib/email';

// POST - Solicitar recuperação de senha
export async function POST(req: Request) {
    console.log('\n🔵 ========== INÍCIO: Recuperação de Senha ==========');
    try {
        const body = await req.json();
        const { email } = body;
        console.log('📥 Email recebido:', email);

        if (!email) {
            return NextResponse.json(
                { error: 'Email é obrigatório' },
                { status: 400 }
            );
        }

        // Buscar usuário pelo email
        console.log('🔍 Buscando usuário no banco de dados...');
        const user = await prisma.user.findUnique({
            where: { email },
        });

        // Verificar se o usuário existe
        if (!user) {
            console.log('⚠️  Usuário não encontrado');
            console.log('🔴 ========== FIM: Recuperação de Senha ==========\n');
            return NextResponse.json(
                { 
                    success: false,
                    userFound: false,
                    message: 'Este email não está cadastrado em nosso sistema. Verifique se o email está correto ou crie uma conta.' 
                },
                { status: 200 }
            );
        }
        
        console.log('✅ Usuário encontrado:', user.email);

        // Gerar token de reset (válido por 1 hora)
        const jwtSecret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
        if (!jwtSecret) {
            console.error('JWT_SECRET não está definido');
            return NextResponse.json(
                { error: 'Erro de configuração do servidor' },
                { status: 500 }
            );
        }

        console.log('🔑 Gerando token JWT...');
        const resetToken = jwt.sign(
            { 
                userId: user.id, 
                email: user.email,
                type: 'password-reset'
            },
            jwtSecret,
            { expiresIn: '1h' }
        );

        // Criar URL de reset
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';
        const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;
        console.log('🔗 URL de reset gerada:', resetUrl);

        // Enviar email de recuperação
        console.log('📧 Chamando função de envio de email...');
        try {
            await sendPasswordResetEmail(user.email, resetUrl, user.name);
            console.log('✅ Função de envio de email executada com sucesso');
            
            console.log('🔴 ========== FIM: Recuperação de Senha ==========\n');
            return NextResponse.json(
                { 
                    success: true,
                    userFound: true,
                    message: 'Email de recuperação enviado! Verifique sua caixa de entrada.' 
                },
                { status: 200 }
            );
        } catch (emailError: any) {
            console.error('❌ ERRO na função de envio de email:', emailError);
            
            // Trata erros específicos de envio de email
            const errorMessage = emailError?.message || String(emailError);
            
            if (errorMessage === 'EMAIL_NOT_EXISTS') {
                // Email não existe - mas não expomos isso por segurança
                // Retornamos mensagem genérica
                console.log('⚠️ Email não existe, mas retornando mensagem genérica por segurança');
                return NextResponse.json(
                    { 
                        success: true,
                        userFound: true,
                        message: 'Email de recuperação enviado! Verifique sua caixa de entrada.' 
                    },
                    { status: 200 }
                );
            }
            
            if (errorMessage === 'EMAIL_AUTH_ERROR') {
                console.error('❌ Erro de autenticação do email remetente');
                return NextResponse.json(
                    { 
                        success: false,
                        userFound: true,
                        error: 'EMAIL_CONFIG_ERROR',
                        message: 'Erro na configuração do servidor de email. Entre em contato com o suporte.' 
                    },
                    { status: 500 }
                );
            }
            
            if (errorMessage === 'EMAIL_CONNECTION_ERROR') {
                console.error('❌ Erro de conexão com servidor de email');
                return NextResponse.json(
                    { 
                        success: false,
                        userFound: true,
                        error: 'EMAIL_CONNECTION_ERROR',
                        message: 'Erro ao conectar com servidor de email. Tente novamente em alguns instantes.' 
                    },
                    { status: 500 }
                );
            }
            
            // Para outros erros, retorna mensagem genérica por segurança
            console.error('❌ Erro desconhecido ao enviar email');
            return NextResponse.json(
                { 
                    success: true,
                    userFound: true,
                    message: 'Email de recuperação enviado! Verifique sua caixa de entrada.' 
                },
                { status: 200 }
            );
        }
    } catch (error) {
        console.error('Erro ao processar recuperação de senha:', error);
        return NextResponse.json(
            { error: 'Erro ao processar solicitação' },
            { status: 500 }
        );
    }
}
