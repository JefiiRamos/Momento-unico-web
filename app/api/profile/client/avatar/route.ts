import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { bucket } from '@/lib/firebase-admin';

// POST - Upload de avatar do cliente
export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        // Buscar o usuário pelo ID (mais confiável que email, pois não muda)
        const user = await prisma.user.findUnique({
            where: { id: parseInt(session.user.id as string) },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        // Verificar se é um cliente
        if (user.role !== 'CLIENTE') {
            return NextResponse.json(
                { error: 'Acesso negado. Apenas clientes podem atualizar o avatar.' },
                { status: 403 }
            );
        }

        const formData = await req.formData();
        const file = formData.get('avatar') as File;

        if (!file) {
            return NextResponse.json(
                { error: 'Nenhum arquivo enviado' },
                { status: 400 }
            );
        }

        // Validar tipo de arquivo
        if (!file.type.startsWith('image/')) {
            return NextResponse.json(
                { error: 'Apenas imagens são permitidas' },
                { status: 400 }
            );
        }

        // Validar tamanho (máximo 5MB)
        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json(
                { error: 'A imagem deve ter no máximo 5MB' },
                { status: 400 }
            );
        }

        // Converter para buffer
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Gerar nome único
        const ext = file.name.split('.').pop() || 'jpg';
        const storagePath = `avatars/${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

        // Upload para Firebase Storage
        const gcsFile = bucket.file(storagePath);
        await gcsFile.save(buffer, {
            contentType: file.type,
            public: true,
            resumable: false,
        });

        // Obter URL pública
        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

        // Atualizar avatar no banco
        await prisma.user.update({
            where: { id: user.id },
            data: { avatar: publicUrl },
        });

        return NextResponse.json({
            success: true,
            avatarUrl: publicUrl,
        }, { status: 200 });
    } catch (error) {
        console.error('POST /api/profile/client/avatar ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao fazer upload do avatar.' },
            { status: 500 }
        );
    }
}
