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

        // Cria a sessão no wppconnect (inicia o processo de conexão) usando a sessão do usuário
        await wppConnectClient.createSession(sessionName);

        // Aguarda um pouco para a sessão iniciar
        await new Promise((resolve) => setTimeout(resolve, 3000));

        // Tenta obter o QR Code várias vezes (pode demorar um pouco para ser gerado)
        let qrResponse = null;
        for (let i = 0; i < 8; i++) {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            try {
                // Tenta obter do endpoint getqrcode
                qrResponse = await wppConnectClient.getQRCode(sessionName);
                if (qrResponse.qrcode?.base64Image) {
                    break;
                }
                
                // Se não tiver QR Code ainda, tenta obter do status
                const statusResponse = await wppConnectClient.getConnectionStatus(sessionName);
                if (statusResponse.qrcode?.base64Image) {
                    qrResponse = statusResponse;
                    break;
                }
            } catch (error) {
                console.log(`Tentativa ${i + 1} de obter QR Code falhou, tentando novamente...`);
            }
        }

        if (qrResponse?.qrcode?.base64Image) {
            // O base64Image já vem como base64 puro, então montamos o data URL
            const qrCodeDataUrl = qrResponse.qrcode.base64Image.startsWith('data:')
                ? qrResponse.qrcode.base64Image
                : `data:image/png;base64,${qrResponse.qrcode.base64Image}`;
            
            return NextResponse.json({
                qrCode: qrCodeDataUrl,
                message: 'Escaneie o QR Code com seu WhatsApp',
            });
        } else {
            // Se não tiver QR Code ainda, retorna que está criando mas indica que o modal deve ficar aberto
            return NextResponse.json({
                message: 'Sessão sendo criada, o QR Code aparecerá em breve no modal',
                creating: true,
            });
        }
    } catch (error) {
        console.error('Erro ao conectar:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao iniciar conexão com WhatsApp' },
            { status: 500 }
        );
    }
}
