import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { getServerSession } from 'next-auth';
import { bucket } from '@/lib/firebase-admin';

/**
 * API Proxy para fazer download de arquivos do Firebase Storage
 * Isso resolve problemas de CORS ao fazer download direto do frontend
 */
export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const body = await req.json();
        const { fileUrl, filename } = body;

        if (!fileUrl) {
            return NextResponse.json(
                { error: 'fileUrl é obrigatório' },
                { status: 400 }
            );
        }

        // Extrai o path do arquivo da URL do Firebase Storage
        // Ex: https://storage.googleapis.com/bucket-name/path/to/file.ext
        let filePath: string;
        
        if (fileUrl.includes('storage.googleapis.com')) {
            // Extrai o path após o nome do bucket
            const urlParts = fileUrl.split('storage.googleapis.com/');
            if (urlParts.length < 2) {
                throw new Error('URL do Firebase Storage inválida');
            }
            const pathAfterBucket = urlParts[1];
            const bucketName = bucket.name;
            
            // Remove o nome do bucket do início do path
            if (pathAfterBucket.startsWith(bucketName + '/')) {
                filePath = pathAfterBucket.substring(bucketName.length + 1);
            } else {
                filePath = pathAfterBucket;
            }
        } else {
            // Se não for URL do Firebase Storage, faz download direto via fetch
            const response = await fetch(fileUrl);
            
            if (!response.ok) {
                return NextResponse.json(
                    { error: 'Erro ao baixar arquivo' },
                    { status: response.status }
                );
            }

            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const contentType = response.headers.get('content-type') || 'application/octet-stream';

            // Codifica o filename para usar apenas caracteres ASCII (remove caracteres especiais do header)
            const safeFilename = (filename || 'download')
                .replace(/[^\x20-\x7E]/g, '_') // Substitui caracteres não-ASCII por underscore
                .replace(/"/g, "'"); // Substitui aspas por apóstrofes
            
            return new NextResponse(buffer, {
                headers: {
                    'Content-Type': contentType,
                    'Content-Disposition': `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(filename || 'download')}`,
                },
            });
        }

        // Obtém o arquivo do Firebase Storage
        const file = bucket.file(filePath);
        
        // Verifica se o arquivo existe
        const [exists] = await file.exists();
        if (!exists) {
            return NextResponse.json(
                { error: 'Arquivo não encontrado no Firebase Storage' },
                { status: 404 }
            );
        }

        // Obtém os metadados do arquivo
        const [metadata] = await file.getMetadata();
        const contentType = metadata.contentType || 'application/octet-stream';

        // Faz download do arquivo
        const [buffer] = await file.download();

        // Codifica o filename para usar apenas caracteres ASCII (remove caracteres especiais do header)
        const safeFilename = (filename || metadata.name || 'download')
            .replace(/[^\x20-\x7E]/g, '_') // Substitui caracteres não-ASCII por underscore
            .replace(/"/g, "'"); // Substitui aspas por apóstrofes
        
        // Retorna o arquivo como resposta binária
        return new NextResponse(buffer, {
            headers: {
                'Content-Type': contentType,
                'Content-Disposition': `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(filename || metadata.name || 'download')}`,
            },
        });
    } catch (error) {
        console.error('Erro ao fazer download do arquivo:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao fazer download do arquivo' },
            { status: 500 }
        );
    }
}
