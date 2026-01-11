import { NextResponse } from 'next/server';
import { wppConnectClient } from '@/lib/wppconnect-client';

export async function GET() {
    try {
        const status = await wppConnectClient.getConnectionStatus();

        // Mapeia o connectionState do wppconnect para o formato esperado
        const connectionState = status.connectionState || 'UNKNOWN';
        const isConnected = connectionState === 'CONNECTED';

        // Se o servidor não está disponível, retorna status desconectado amigável
        if (status.message?.includes('não está disponível') || status.connectionState === 'DISCONNECTED') {
            return NextResponse.json({
                connected: false,
                status: 'disconnected',
                message: status.message || 'Servidor WPPConnect não está disponível',
            });
        }

        // Se a sessão não existe (404 tratado), retorna desconectado
        if (status.connectionState === 'DISCONNECTED' && status.message === 'Sessão não encontrada') {
            return NextResponse.json({
                connected: false,
                status: 'disconnected',
                message: status.message,
            });
        }

        // Tenta obter QR Code do status se não tiver no response
        let qrCode = status.qrcode?.base64Image;
        if (!qrCode && (connectionState === 'QRCODE' || connectionState === 'CREATING' || connectionState === 'QR_CODE')) {
            // Se estiver em estado QRCODE ou CREATING, tenta buscar o QR Code diretamente
            try {
                const qrResponse = await wppConnectClient.getQRCode();
                if (qrResponse.qrcode?.base64Image) {
                    qrCode = qrResponse.qrcode.base64Image;
                }
            } catch (error) {
                // Ignora erro, o QR Code pode não estar disponível ainda
            }
        }

        return NextResponse.json({
            connected: isConnected,
            status: connectionState.toLowerCase() as 'connected' | 'connecting' | 'disconnected' | 'error',
            phoneNumber: status.numberInfo?.id,
            name: status.numberInfo?.id, // Pode ser melhorado buscando o nome do perfil
            qrCode: qrCode 
                ? (qrCode.startsWith('data:') 
                    ? qrCode 
                    : `data:image/png;base64,${qrCode}`)
                : undefined,
            message: status.message,
        });
    } catch (error) {
        console.error('Erro ao verificar status:', error);
        return NextResponse.json(
            {
                connected: false,
                status: 'error',
                message: error instanceof Error ? error.message : 'Erro ao verificar status',
            },
            { status: 500 }
        );
    }
}
