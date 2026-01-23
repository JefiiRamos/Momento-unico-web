import { NextResponse } from 'next/server';
import { wppConnectClient } from '@/lib/wppconnect-client';
import { getCurrentUserSessionName } from '@/lib/whatsapp-session-helper';

export const maxDuration = 10; // ✅ Timeout de 10 segundos para evitar 504

export async function GET() {
    try {
        // Obtém o nome da sessão do usuário logado
        const sessionName = await getCurrentUserSessionName();
        
        if (!sessionName) {
            return NextResponse.json(
                {
                    connected: false,
                    status: 'disconnected',
                    message: 'Usuário não autenticado',
                },
                { status: 200 } // ✅ Retorna 200 em vez de 401 para não quebrar frontend
            );
        }

        // ✅ Timeout de 8 segundos para evitar 504 do Nginx
        const statusPromise = wppConnectClient.getConnectionStatus(sessionName);
        const timeoutPromise = new Promise<any>((_, reject) => 
            setTimeout(() => reject(new Error('TIMEOUT')), 8000)
        );
        
        let status;
        try {
            status = await Promise.race([statusPromise, timeoutPromise]);
        } catch (timeoutError: any) {
            if (timeoutError?.message === 'TIMEOUT') {
                console.warn(`[WhatsApp Status] Timeout ao verificar status para ${sessionName}`);
                return NextResponse.json({
                    connected: false,
                    status: 'disconnected',
                    message: 'Timeout ao verificar status. Tente novamente.',
                }, { status: 200 });
            }
            throw timeoutError;
        }

        // Mapeia o connectionState do wppconnect para o formato esperado
        const connectionState = (status.connectionState || 'UNKNOWN') as string;
        const isConnected = connectionState === 'CONNECTED';

        // Detecta se foi desconectado (incluindo frame desconectado)
        const isDisconnected = 
            status.message?.includes('não está disponível') || 
            status.message?.includes('desconectado') ||
            status.message?.includes('foi desconectado') ||
            connectionState === 'DISCONNECTED';

        // Se o servidor não está disponível ou foi desconectado, retorna status desconectado amigável
        if (isDisconnected) {
            return NextResponse.json({
                connected: false,
                status: 'disconnected',
                message: status.message || 'WhatsApp foi desconectado. Reconecte para continuar.',
            });
        }

        // Se a sessão não existe (404 tratado), retorna desconectado
        if (connectionState === 'DISCONNECTED' && status.message === 'Sessão não encontrada') {
            return NextResponse.json({
                connected: false,
                status: 'disconnected',
                message: status.message,
            });
        }

        // Tenta obter QR Code do status se não tiver no response
        let qrCode = status.qrcode?.base64Image;
        const needsQRCode = connectionState === 'QRCODE' || connectionState === 'CREATING' || connectionState === 'QR_CODE';
        if (!qrCode && needsQRCode) {
                // Se estiver em estado QRCODE ou CREATING, tenta buscar o QR Code diretamente
                try {
                    const qrResponse = await wppConnectClient.getQRCode(sessionName);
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
    } catch (error: any) {
        const errorMessage = error instanceof Error ? error.message : 'Erro ao verificar status';
        const errorBody = error?.body || error?.message || '';
        
        // Detecta erro de frame desconectado
        const isDetachedFrame = 
            errorMessage.includes('Attempted to use detached Frame') ||
            errorMessage.includes('detached Frame') ||
            errorBody.includes('Attempted to use detached Frame') ||
            errorBody.includes('detached Frame');

        if (isDetachedFrame) {
            console.warn('[WhatsApp Status] Frame desconectado detectado. Retornando status desconectado.');
            return NextResponse.json({
                connected: false,
                status: 'disconnected',
                message: 'WhatsApp foi desconectado. Por favor, reconecte o WhatsApp para continuar.',
            });
        }

        // ✅ Detecta timeout/504 especificamente
        const isTimeout = 
            errorMessage.includes('504') ||
            errorMessage.includes('Gateway Timeout') ||
            errorMessage.includes('TIMEOUT') ||
            errorMessage.includes('timeout') ||
            errorBody.includes('504') ||
            errorBody.includes('Gateway Timeout');

        if (isTimeout) {
            console.warn('[WhatsApp Status] Timeout detectado. Retornando status desconectado.');
            return NextResponse.json({
                connected: false,
                status: 'disconnected',
                message: 'Timeout ao verificar status. O servidor pode estar sobrecarregado.',
            }, { status: 200 });
        }

        // ✅ Detecta erro de conexão com WPPConnect
        const isConnectionError = 
            errorMessage.includes('ECONNREFUSED') ||
            errorMessage.includes('fetch failed') ||
            errorMessage.includes('WPPConnect não está disponível');

        if (isConnectionError) {
            console.warn('[WhatsApp Status] Erro de conexão detectado. Retornando status desconectado.');
            return NextResponse.json({
                connected: false,
                status: 'disconnected',
                message: 'Servidor WPPConnect não está disponível. Verifique se o servidor está rodando.',
            }, { status: 200 });
        }

        console.error('[WhatsApp Status] Erro ao verificar status:', error);
        // ✅ Retorna 200 em vez de 500 para não quebrar o frontend
        return NextResponse.json(
            {
                connected: false,
                status: 'error',
                message: errorMessage,
            },
            { status: 200 }
        );
    }
}
