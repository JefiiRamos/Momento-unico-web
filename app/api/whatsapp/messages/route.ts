import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { getServerSession } from 'next-auth';
import { wppConnectClient } from '@/lib/wppconnect-client';
import { getCurrentUserSessionName } from '@/lib/whatsapp-session-helper';
import { bucket } from '@/lib/firebase-admin';

export async function GET(req: Request) {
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

        const { searchParams } = new URL(req.url);
        const chatId = searchParams.get('chatId');
        const amount = parseInt(searchParams.get('amount') || '50');

        if (!chatId) {
            return NextResponse.json(
                { error: 'chatId é obrigatório' },
                { status: 400 }
            );
        }

        const history = await wppConnectClient.getChatHistory(chatId, amount, sessionName);

        if (history.status && history.messages) {
            return NextResponse.json({
                messages: history.messages,
            });
        } else {
            return NextResponse.json(
                { error: history.message || 'Erro ao buscar mensagens' },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error('Erro ao buscar mensagens:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao buscar mensagens' },
            { status: 500 }
        );
    }
}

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
        const { chatId, phoneNumber, message, type, fileUrl, filename, caption } = body;

        // Aceita chatId ou phoneNumber (compatibilidade)
        const targetId = chatId || phoneNumber;
        
        if (!targetId) {
            return NextResponse.json(
                { error: 'chatId ou phoneNumber é obrigatório' },
                { status: 400 }
            );
        }

        let result;
        let uploadedImageUrl: string | undefined;
        let uploadedFileUrl: string | undefined;

        // Envia baseado no tipo de mensagem
        if (type === 'image' && fileUrl) {
            // Envia imagem
            if (!fileUrl) {
                return NextResponse.json(
                    { error: 'fileUrl é obrigatório para envio de imagem' },
                    { status: 400 }
                );
            }
            
            let imagePath = fileUrl;
            
            // Se fileUrl é um data URL (base64), faz upload para Firebase Storage
            if (fileUrl.startsWith('data:image/')) {
                try {
                    // Extrai o mime type e os dados base64
                    const matches = fileUrl.match(/^data:image\/(\w+);base64,(.+)$/);
                    if (!matches) {
                        return NextResponse.json(
                            { error: 'Formato de data URL inválido' },
                            { status: 400 }
                        );
                    }
                    
                    const mimeType = matches[1]; // jpeg, png, etc.
                    const base64Data = matches[2];
                    const buffer = Buffer.from(base64Data, 'base64');
                    
                    // Gera nome único para o arquivo
                    const ext = mimeType === 'jpeg' ? 'jpg' : mimeType;
                    const storagePath = `whatsapp-images/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
                    
                    // Faz upload para Firebase Storage
                    const gcsFile = bucket.file(storagePath);
                    await gcsFile.save(buffer, {
                        contentType: `image/${mimeType}`,
                        public: true,
                        resumable: false,
                    });
                    
                    // Obtém URL pública
                    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
                    
                    // Usa a URL pública do Firebase
                    imagePath = publicUrl;
                    uploadedImageUrl = publicUrl; // Salva para retornar ao frontend
                } catch (uploadError) {
                    console.error('Erro ao fazer upload da imagem para Firebase:', uploadError);
                    return NextResponse.json(
                        { error: 'Erro ao processar imagem' },
                        { status: 500 }
                    );
                }
            }
            
            result = await wppConnectClient.sendImage(
                targetId,
                imagePath,
                filename || 'imagem.jpg',
                caption || message || '',
                sessionName
            );
        } else if (type === 'file' && fileUrl) {
            // Envia arquivo/documento
            if (!fileUrl) {
                return NextResponse.json(
                    { error: 'fileUrl é obrigatório para envio de arquivo' },
                    { status: 400 }
                );
            }
            
            let filePath = fileUrl;
            
            // Se fileUrl é um data URL, faz upload para Firebase Storage
            if (fileUrl.startsWith('data:')) {
                try {
                    // Extrai o mime type e os dados base64
                    const matches = fileUrl.match(/^data:([^;]+);base64,(.+)$/);
                    if (!matches) {
                        return NextResponse.json(
                            { error: 'Formato de data URL inválido' },
                            { status: 400 }
                        );
                    }
                    
                    const mimeType = matches[1];
                    const base64Data = matches[2];
                    const buffer = Buffer.from(base64Data, 'base64');
                    
                    // Determina extensão do arquivo
                    const ext = filename?.split('.').pop() || 'bin';
                    
                    // Gera nome único para o arquivo
                    const storagePath = `whatsapp-files/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
                    
                    // Faz upload para Firebase Storage
                    const gcsFile = bucket.file(storagePath);
                    await gcsFile.save(buffer, {
                        contentType: mimeType,
                        public: true,
                        resumable: false,
                    });
                    
                    // Obtém URL pública
                    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
                    
                    // Usa a URL pública do Firebase
                    filePath = publicUrl;
                    uploadedFileUrl = publicUrl; // Salva para retornar ao frontend
                } catch (uploadError) {
                    console.error('Erro ao fazer upload do arquivo para Firebase:', uploadError);
                    return NextResponse.json(
                        { error: 'Erro ao processar arquivo' },
                        { status: 500 }
                    );
                }
            }
            
            result = await wppConnectClient.sendFile(
                targetId,
                filePath,
                filename || 'documento.pdf',
                caption || message || '',
                sessionName
            );
        } else {
            // Envia texto simples
            if (!message) {
                return NextResponse.json(
                    { error: 'message é obrigatório para envio de texto' },
                    { status: 400 }
                );
            }
            result = await wppConnectClient.sendMessage(targetId, message, sessionName);
        }

        if (result.status) {
            return NextResponse.json({
                success: true,
                messageId: result.message,
                imageUrl: uploadedImageUrl, // Retorna URL do Firebase se houver upload
                fileUrl: uploadedFileUrl, // Retorna URL do Firebase se houver upload
            });
        } else {
            return NextResponse.json(
                { error: result.message || 'Erro ao enviar mensagem' },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao enviar mensagem' },
            { status: 500 }
        );
    }
}
