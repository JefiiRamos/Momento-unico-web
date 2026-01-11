import { NextRequest, NextResponse } from 'next/server';
import { WorkStatus } from '@prisma/client';
import { bucket } from '../../../../../lib/firebase-admin';
import { prisma } from '../../../../../lib/prisma';

export const runtime = 'nodejs';

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> } // 👈 params é Promise
) {
    try {
        const { id } = await context.params; // 👈 await aqui
        const workId = Number(id);

        if (!workId || Number.isNaN(workId)) {
            return NextResponse.json(
                { error: 'ID de trabalho inválido' },
                { status: 400 }
            );
        }

        const formData = await req.formData();
        const files = formData.getAll('files') as File[];
        const observation = formData.get('observation') as string | null;

        if (!files || files.length === 0) {
            return NextResponse.json(
                { error: 'Nenhum arquivo enviado' },
                { status: 400 }
            );
        }

        const uploads: { url: string; filename: string }[] = [];

        for (const file of files) {
            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);

            const originalName = file.name || 'image';
            const ext = originalName.includes('.')
                ? originalName.split('.').pop()
                : 'jpg';

            const path = `works/${workId}/${Date.now()}-${Math.random()
                .toString(36)
                .slice(2)}.${ext}`;

            const gcsFile = bucket.file(path);

            await gcsFile.save(buffer, {
                contentType: file.type || 'image/jpeg',
                public: true,
                resumable: false,
            });

            const publicUrl = `https://storage.googleapis.com/${bucket.name}/${path}`;

            uploads.push({
                url: publicUrl,
                filename: originalName,
            });
        }

        if (uploads.length) {
            await prisma.workImage.createMany({
                data: uploads.map((u) => ({
                    workId,
                    url: u.url,
                    filename: u.filename,
                })),
            });
        }

        // Atualizar observação e status para CONCLUÍDA quando fotos forem enviadas
        const updateData: any = {
            status: WorkStatus.CONCLUIDA,
        };

        if (observation && observation.trim().length > 0) {
            updateData.observation = observation.trim();
        }

        await prisma.work.update({
            where: { id: workId },
            data: updateData,
        });

        return NextResponse.json(
            {
                success: true,
                images: uploads,
            },
            { status: 200 }
        );
    } catch (err) {
        console.error('UPLOAD WORK IMAGES ERROR:', err);
        return NextResponse.json(
            { error: 'Erro ao fazer upload das imagens' },
            { status: 500 }
        );
    }
}
