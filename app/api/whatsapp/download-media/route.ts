import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { getServerSession } from 'next-auth';
import { getCurrentUserSessionName } from '@/lib/whatsapp-session-helper';
import { prisma } from '@/lib/prisma';

/**
 * Obtém a URL base do WPPConnect baseado no ambiente
 * - Prioridade 1: WPPCONNECT_BASE_URL (variável de ambiente explícita)
 * - Prioridade 2: Produção (Vercel) - usa URL de produção
 * - Prioridade 3: Desenvolvimento local
 */
function getWppConnectBaseUrl(): string {
    // Prioridade 1: Variável de ambiente explícita
    if (process.env.WPPCONNECT_BASE_URL) {
        return process.env.WPPCONNECT_BASE_URL.replace(/\/$/, ''); // Remove barra final se existir
    }
    
    // Prioridade 2: Produção (Vercel)
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
        return 'https://wppmomentounico.solidtech.digital';
    }
    
    // Prioridade 3: Desenvolvimento local
    return 'http://localhost:3007';
}

const WPPCONNECT_BASE_URL = getWppConnectBaseUrl();

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        // Obtém o nome da sessão do usuário logado
        const sessionName = await getCurrentUserSessionName();
        
        if (!sessionName) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        const body = await req.json();
        const { messageId } = body;

        if (!messageId) {
            return NextResponse.json(
                { error: 'messageId é obrigatório' },
                { status: 400 }
            );
        }

        // Primeiro, tenta buscar no banco de dados
        try {
            const chatFile = await prisma.chatFile.findFirst({
                where: {
                    messageId: messageId,
                },
                orderBy: {
                    createdAt: 'desc',
                },
            });

            if (chatFile && chatFile.fileUrl) {
                // Se encontrou no banco, retorna a URL do Firebase Storage
                // O frontend fará o download direto da URL
                return NextResponse.json({
                    fileUrl: chatFile.fileUrl,
                    filename: chatFile.filename,
                    mimeType: chatFile.mimeType || 'application/octet-stream',
                    fromDatabase: true,
                });
            }
        } catch (dbError) {
            // Se der erro ao buscar no banco, continua tentando via WPPConnect
            console.log('Erro ao buscar arquivo no banco (não crítico):', dbError);
        }

        // Tenta primeiro o endpoint POST (mais novo)
        let response = await fetch(`${WPPCONNECT_BASE_URL}/${sessionName}/download-media`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ messageId }),
        });

        let data = await response.json().catch(() => ({}));

        // Verifica se é erro de "message not found" (pode vir como 500 com "Erro interno" mas o erro real está no campo error)
        const isMessageNotFound = 
            data.reason === 'message_not_found' ||
            data.message?.includes('not found') ||
            data.message?.includes('não encontrada') ||
            data.error?.includes('not found') ||
            data.error?.includes('não encontrada') ||
            data.error?.includes('Message') && data.error?.includes('not found');

        // Se o POST falhar com "not found", tenta o endpoint GET (mais antigo, mais robusto)
        if (!response.ok && (isMessageNotFound || response.status === 404)) {
            console.log(`⚠️ POST falhou para ${messageId}, tentando GET...`);
            
            // Tenta o endpoint GET que é mais robusto
            response = await fetch(`${WPPCONNECT_BASE_URL}/${sessionName}/downloadmedia/${encodeURIComponent(messageId)}`, {
                method: 'GET',
            });

            // Se for um buffer (arquivo), converte para base64
            if (response.ok && response.headers.get('content-type')?.startsWith('application/octet-stream') || 
                response.headers.get('content-type')?.startsWith('image/') ||
                response.headers.get('content-type')?.startsWith('video/') ||
                response.headers.get('content-type')?.startsWith('audio/')) {
                
                const buffer = await response.arrayBuffer();
                const base64 = Buffer.from(buffer).toString('base64');
                const mimetype = response.headers.get('content-type') || 'application/octet-stream';
                
                return NextResponse.json({
                    base64: base64,
                    mimetype: mimetype,
                });
            }

            // Se o GET também falhar, retorna erro
            if (!response.ok) {
                const errorText = await response.text().catch(() => '');
                let errorData;
                try {
                    errorData = JSON.parse(errorText);
                } catch {
                    errorData = { message: errorText || 'Erro desconhecido' };
                }
                
                return NextResponse.json(
                    { error: errorData.message || 'Arquivo não encontrado. Ele pode ter sido removido ou não estar mais disponível no WhatsApp.' },
                    { status: 404 }
                );
            }

            // Se o GET retornar JSON, processa normalmente
            try {
                data = await response.json();
            } catch {
                // Se não for JSON, já foi processado como buffer acima
                return;
            }
        }

        if (!response.ok) {
            // Se for erro de "message not found", retorna 404
            const isNotFound = 
                data.reason === 'message_not_found' ||
                data.message?.includes('not found') ||
                data.message?.includes('não encontrada') ||
                data.error?.includes('not found') ||
                data.error?.includes('não encontrada') ||
                data.error?.includes('Message') && data.error?.includes('not found');
            
            if (isNotFound || response.status === 404) {
                return NextResponse.json(
                    { error: 'Arquivo não encontrado. Ele pode ter sido removido ou não estar mais disponível no WhatsApp.' },
                    { status: 404 }
                );
            }
            
            return NextResponse.json(
                { error: data.message || data.error || 'Erro ao baixar mídia' },
                { status: response.status }
            );
        }

        // O WPPConnect POST retorna 'data' (não 'base64') quando status é true
        if (data.status && data.data) {
            return NextResponse.json({
                base64: data.data,
                mimetype: data.mimetype || 'application/octet-stream',
            });
        }

        // Se chegou aqui e não tem data, é erro
        return NextResponse.json(
            { error: data.message || 'Erro ao baixar mídia' },
            { status: 500 }
        );
    } catch (error) {
        console.error('Erro ao baixar mídia:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao baixar mídia' },
            { status: 500 }
        );
    }
}
