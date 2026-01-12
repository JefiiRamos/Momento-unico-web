import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { getServerSession } from 'next-auth';
import { wppConnectClient } from '@/lib/wppconnect-client';
import { getCurrentUserSessionName, getCurrentUserId } from '@/lib/whatsapp-session-helper';
import { bucket } from '@/lib/firebase-admin';
import { prisma } from '@/lib/prisma';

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
        let finalFileUrl: string | undefined; // URL final do arquivo (Firebase ou original)
        let finalMimeType: string | undefined; // MIME type final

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
                    finalFileUrl = publicUrl;
                    finalMimeType = `image/${mimeType}`;
                } catch (uploadError) {
                    console.error('Erro ao fazer upload da imagem para Firebase:', uploadError);
                    return NextResponse.json(
                        { error: 'Erro ao processar imagem' },
                        { status: 500 }
                    );
                }
            } else if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
                // Se já é uma URL HTTP, faz download e upload para Firebase Storage
                try {
                    console.log('📥 Fazendo download da URL HTTP para fazer upload ao Firebase...');
                    const response = await fetch(fileUrl);
                    if (!response.ok) {
                        throw new Error(`Erro ao fazer download: ${response.statusText}`);
                    }
                    
                    const arrayBuffer = await response.arrayBuffer();
                    const buffer = Buffer.from(arrayBuffer);
                    
                    // Detecta mimeType do header ou pela extensão
                    const contentType = response.headers.get('content-type') || 'image/jpeg';
                    const ext = filename?.split('.').pop() || (contentType.includes('jpeg') ? 'jpg' : contentType.split('/')[1] || 'jpg');
                    
                    // Gera nome único para o arquivo
                    const storagePath = `whatsapp-images/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
                    
                    // Faz upload para Firebase Storage
                    const gcsFile = bucket.file(storagePath);
                    await gcsFile.save(buffer, {
                        contentType: contentType,
                        public: true,
                        resumable: false,
                    });
                    
                    // Obtém URL pública
                    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
                    
                    // Usa a URL pública do Firebase
                    imagePath = publicUrl;
                    uploadedImageUrl = publicUrl;
                    finalFileUrl = publicUrl;
                    finalMimeType = contentType;
                    
                    console.log('✅ Imagem enviada para Firebase Storage:', publicUrl);
                } catch (uploadError) {
                    console.error('Erro ao fazer upload da imagem HTTP para Firebase:', uploadError);
                    // Se falhar, usa a URL original como fallback
                    finalFileUrl = fileUrl;
                    finalMimeType = 'image/jpeg';
                }
            } else {
                // Se não for data URL nem HTTP, usa diretamente (fallback)
                finalFileUrl = fileUrl;
                finalMimeType = 'image/jpeg';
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
                    finalFileUrl = publicUrl;
                    finalMimeType = mimeType;
                } catch (uploadError) {
                    console.error('Erro ao fazer upload do arquivo para Firebase:', uploadError);
                    return NextResponse.json(
                        { error: 'Erro ao processar arquivo' },
                        { status: 500 }
                    );
                }
            } else if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
                // Se já é uma URL HTTP, faz download e upload para Firebase Storage
                try {
                    console.log('📥 Fazendo download da URL HTTP para fazer upload ao Firebase...');
                    const response = await fetch(fileUrl);
                    if (!response.ok) {
                        throw new Error(`Erro ao fazer download: ${response.statusText}`);
                    }
                    
                    const arrayBuffer = await response.arrayBuffer();
                    const buffer = Buffer.from(arrayBuffer);
                    
                    // Detecta mimeType do header ou pela extensão
                    const contentType = response.headers.get('content-type') || 'application/octet-stream';
                    const ext = filename?.split('.').pop() || 'bin';
                    
                    // Gera nome único para o arquivo
                    const storagePath = `whatsapp-files/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
                    
                    // Faz upload para Firebase Storage
                    const gcsFile = bucket.file(storagePath);
                    await gcsFile.save(buffer, {
                        contentType: contentType,
                        public: true,
                        resumable: false,
                    });
                    
                    // Obtém URL pública
                    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;
                    
                    // Usa a URL pública do Firebase
                    filePath = publicUrl;
                    uploadedFileUrl = publicUrl;
                    finalFileUrl = publicUrl;
                    finalMimeType = contentType;
                    
                    console.log('✅ Arquivo enviado para Firebase Storage:', publicUrl);
                } catch (uploadError) {
                    console.error('Erro ao fazer upload do arquivo HTTP para Firebase:', uploadError);
                    // Se falhar, usa a URL original como fallback
                    finalFileUrl = fileUrl;
                    const ext = filename?.split('.').pop()?.toLowerCase();
                    if (ext === 'pdf') {
                        finalMimeType = 'application/pdf';
                    } else if (ext === 'doc' || ext === 'docx') {
                        finalMimeType = 'application/msword';
                    } else {
                        finalMimeType = 'application/octet-stream';
                    }
                }
            } else {
                // Se não for data URL nem HTTP, usa diretamente (fallback)
                finalFileUrl = fileUrl;
                const ext = filename?.split('.').pop()?.toLowerCase();
                if (ext === 'pdf') {
                    finalMimeType = 'application/pdf';
                } else {
                    finalMimeType = 'application/octet-stream';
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
            // O result.message pode ser o ID da mensagem ou uma string de erro
            // Se for um erro sobre mensagem não encontrada, ainda consideramos sucesso
            // pois a mensagem foi enviada, apenas o ID não está disponível imediatamente
            const messageId = result.message;
            const isMessageNotFoundError = typeof messageId === 'string' && 
                (messageId.includes('not found') || messageId.includes('não encontrada'));
            
            // Salva no banco de dados se tiver arquivo ou imagem (ANTES de retornar)
            const userId = await getCurrentUserId();
            const fileUrlToSave = finalFileUrl || uploadedFileUrl || uploadedImageUrl;
            if (userId && fileUrlToSave && (type === 'file' || type === 'image')) {
                try {
                    const finalFilename = filename || (type === 'image' ? 'imagem.jpg' : 'arquivo');
                    const mimeTypeToSave = finalMimeType || 
                        (type === 'image' ? 'image/jpeg' : 
                        (filename?.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream'));
                    
                    const messageIdToSave = (isMessageNotFoundError || typeof messageId !== 'string') ? null : messageId;
                    
                    console.log('💾 Salvando arquivo no banco:', {
                        userId,
                        chatId: targetId,
                        messageId: messageIdToSave,
                        fileUrl: fileUrlToSave,
                        filename: finalFilename,
                        mimeType: mimeTypeToSave,
                    });
                    
                    await prisma.chatFile.create({
                        data: {
                            userId: userId,
                            chatId: targetId,
                            messageId: messageIdToSave,
                            fileUrl: fileUrlToSave,
                            filename: finalFilename,
                            mimeType: mimeTypeToSave,
                            fileSize: null, // Podemos calcular depois se necessário
                        },
                    });
                    
                    console.log('✅ Arquivo salvo no banco com sucesso!');
                } catch (dbError) {
                    // Log mas não falha a requisição se não conseguir salvar no banco
                    console.error('❌ Erro ao salvar arquivo no banco:', dbError);
                }
            }
            
            if (isMessageNotFoundError) {
                // Mensagem foi enviada, mas o ID não está disponível ainda
                // Isso é comum e não é um erro crítico
                console.log('⚠️ Mensagem enviada, mas ID não disponível imediatamente:', messageId);
                return NextResponse.json({
                    success: true,
                    messageId: null, // ID não disponível
                    imageUrl: uploadedImageUrl,
                    fileUrl: uploadedFileUrl,
                });
            }
            
            return NextResponse.json({
                success: true,
                messageId: messageId,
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
