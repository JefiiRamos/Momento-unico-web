import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { bucket } from '@/lib/firebase-admin';

export const runtime = 'nodejs';

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const workId = Number(id);

        if (!workId || Number.isNaN(workId)) {
            return NextResponse.json(
                { error: 'ID de trabalho inválido' },
                { status: 400 }
            );
        }

        const attachments = await prisma.workAttachment.findMany({
            where: { workId },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json(attachments, { status: 200 });
    } catch (error) {
        console.error('ATTACHMENTS GET ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar anexos.' },
            { status: 500 }
        );
    }
}

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const workId = Number(id);

        if (!workId || Number.isNaN(workId)) {
            return NextResponse.json(
                { error: 'ID de trabalho inválido' },
                { status: 400 }
            );
        }

        const formData = await req.formData();
        const files = formData.getAll('files') as File[];

        if (!files || files.length === 0) {
            return NextResponse.json(
                { error: 'Nenhum arquivo enviado' },
                { status: 400 }
            );
        }

        const uploads: { url: string; filename: string; fileSize: number; mimeType: string }[] = [];

        for (const file of files) {
            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);

            const originalName = file.name || 'attachment';
            const ext = originalName.includes('.')
                ? originalName.split('.').pop()
                : 'bin';

            const path = `works/${workId}/attachments/${Date.now()}-${Math.random()
                .toString(36)
                .slice(2)}.${ext}`;

            const gcsFile = bucket.file(path);

            await gcsFile.save(buffer, {
                contentType: file.type || 'application/octet-stream',
                public: true,
                resumable: false,
            });

            const publicUrl = `https://storage.googleapis.com/${bucket.name}/${path}`;

            uploads.push({
                url: publicUrl,
                filename: originalName,
                fileSize: file.size,
                mimeType: file.type || 'application/octet-stream',
            });
        }

        if (uploads.length) {
            await prisma.workAttachment.createMany({
                data: uploads.map((u) => ({
                    workId,
                    url: u.url,
                    filename: u.filename,
                    fileSize: u.fileSize,
                    mimeType: u.mimeType,
                })),
            });
        }

        return NextResponse.json(
            {
                success: true,
                attachments: uploads,
            },
            { status: 200 }
        );
    } catch (err) {
        console.error('ATTACHMENTS UPLOAD ERROR:', err);
        return NextResponse.json(
            { error: 'Erro ao fazer upload dos anexos' },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { searchParams } = new URL(req.url);
        const attachmentId = searchParams.get('attachmentId');

        if (!attachmentId) {
            return NextResponse.json(
                { error: 'ID do anexo é obrigatório' },
                { status: 400 }
            );
        }

        const attachment = await prisma.workAttachment.findUnique({
            where: { id: Number(attachmentId) },
        });

        if (!attachment) {
            return NextResponse.json(
                { error: 'Anexo não encontrado' },
                { status: 404 }
            );
        }

        // Tentar deletar do Firebase Storage
        try {
            const path = attachment.url.split('/').slice(-2).join('/');
            const file = bucket.file(`works/${attachment.workId}/attachments/${path.split('/').pop()}`);
            await file.delete().catch(() => {
                // Ignora erro se arquivo não existir no storage
            });
        } catch (storageError) {
            console.error('Erro ao deletar do storage:', storageError);
        }

        await prisma.workAttachment.delete({
            where: { id: Number(attachmentId) },
        });

        return NextResponse.json({ success: true }, { status: 200 });
    } catch (error) {
        console.error('ATTACHMENTS DELETE ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao deletar anexo.' },
            { status: 500 }
        );
    }
}
