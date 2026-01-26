import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { bucket } from '@/lib/firebase-admin';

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

        // Verificar se é um freelancer
        if (user.role !== 'PRESTADOR' && user.role !== 'FREELANCER') {
            return NextResponse.json(
                { error: 'Acesso negado. Apenas freelancers podem atualizar este perfil.' },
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

        // Validar tamanho (5MB)
        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json(
                { error: 'A imagem deve ter no máximo 5MB' },
                { status: 400 }
            );
        }

        // Converter File para Buffer
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Gerar nome único para o arquivo
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2, 15);
        const fileExtension = file.name.split('.').pop();
        const fileName = `freelancer-avatars/${user.id}-${timestamp}-${randomString}.${fileExtension}`;

        // Upload para Firebase Storage
        const fileRef = bucket.file(fileName);
        await fileRef.save(buffer, {
            metadata: {
                contentType: file.type,
            },
        });

        // Tornar o arquivo público
        await fileRef.makePublic();

        // Obter URL pública
        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;

        // Atualizar URL do avatar no banco de dados
        await prisma.user.update({
            where: { id: user.id },
            data: { avatar: publicUrl },
        });

        return NextResponse.json(
            { avatarUrl: publicUrl },
            { status: 200 }
        );
    } catch (error: any) {
        console.error('Erro ao fazer upload do avatar:', error);
        return NextResponse.json(
            { error: error.message || 'Erro ao fazer upload do avatar' },
            { status: 500 }
        );
    }
}
