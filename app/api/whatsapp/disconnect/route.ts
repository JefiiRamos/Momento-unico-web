import { NextResponse } from 'next/server';
import { wppConnectClient } from '@/lib/wppconnect-client';

export async function POST() {
    try {
        // Desconecta e limpa a sessão no wppconnect
        const result = await wppConnectClient.disconnectSession();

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
