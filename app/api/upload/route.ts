import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { bucket } from '@/lib/firebase-admin';

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
        }

        const formData = await req.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'Arquivo não fornecido' }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const ext = file.name.split('.').pop() || 'bin';
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
        const storagePath = `uploads/${fileName}`;

        const gcsFile = bucket.file(storagePath);
        await gcsFile.save(buffer, {
            contentType: file.type,
            public: true,
            resumable: false,
        });

        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

        return NextResponse.json({
            url: publicUrl,
            fileName: file.name,
        });
    } catch (error) {
        console.error('Erro ao fazer upload:', error);
        return NextResponse.json(
            { error: 'Erro ao fazer upload do arquivo' },
            { status: 500 }
        );
    }
}
