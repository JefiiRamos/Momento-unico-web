import { NextResponse } from 'next/server';
import { wppConnectClient } from '@/lib/wppconnect-client';
import { getCurrentUserSessionName } from '@/lib/whatsapp-session-helper';

export async function POST() {
    try {
        // Obtém o nome da sessão do usuário logado
        const sessionName = await getCurrentUserSessionName();
        
        if (!sessionName) {
            return NextResponse.json(
                { error: 'Usuário não autenticado' },
                { status: 401 }
            );
        }

        // Desconecta e limpa a sessão no wppconnect
        const result = await wppConnectClient.disconnectSession(sessionName);

        if (result.status) {
            return NextResponse.json({
                success: true,
                message: result.message || 'WhatsApp desconectado com sucesso',
            });
        } else {
            return NextResponse.json(
                { error: result.message || 'Erro ao desconectar WhatsApp' },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error('Erro ao desconectar:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao desconectar WhatsApp' },
            { status: 500 }
        );
    }
}
