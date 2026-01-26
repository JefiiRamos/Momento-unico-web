import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// GET - Buscar perfil do cliente autenticado
export async function GET() {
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
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                companyName: true,
                bio: true,
                address: true,
                city: true,
                state: true,
                zipCode: true,
                avatar: true,
                website: true,
                role: true,
                createdAt: true,
                updatedAt: true,
            },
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
                { error: 'Acesso negado. Apenas clientes podem acessar este perfil.' },
                { status: 403 }
            );
        }

        // Buscar estatísticas do cliente
        const totalWorks = await prisma.work.count({
            where: { userId: user.id },
        });

        const completedWorks = await prisma.work.count({
            where: {
                userId: user.id,
                status: 'CONCLUIDA',
            },
        });

        const totalInvoices = await prisma.invoice.count({
            where: { userId: user.id },
        });

        // Retornar dados do perfil
        return NextResponse.json({
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            companyName: user.companyName || '',
            bio: user.bio || '',
            address: user.address || '',
            city: user.city || '',
            state: user.state || '',
            zipCode: user.zipCode || '',
            avatar: user.avatar || '',
            website: user.website || '',
            createdAt: user.createdAt,
            stats: {
                totalWorks,
                completedWorks,
                totalInvoices,
            },
        }, { status: 200 });
    } catch (error) {
        console.error('GET /api/profile/client ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar perfil do cliente.' },
            { status: 500 }
        );
    }
}

// PUT - Atualizar perfil do cliente autenticado
export async function PUT(req: Request) {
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
                { error: 'Acesso negado. Apenas clientes podem atualizar este perfil.' },
                { status: 403 }
            );
        }

        const body = await req.json();

        // Preparar dados para atualização
        const updateData: any = {};
        if (body.name !== undefined) updateData.name = body.name;
        if (body.email !== undefined) updateData.email = body.email;
        if (body.phone !== undefined) updateData.phone = body.phone || null;
        if (body.companyName !== undefined) updateData.companyName = body.companyName || null;
        if (body.bio !== undefined) updateData.bio = body.bio || null;
        if (body.address !== undefined) updateData.address = body.address || null;
        if (body.city !== undefined) updateData.city = body.city || null;
        if (body.state !== undefined) updateData.state = body.state || null;
        if (body.zipCode !== undefined) updateData.zipCode = body.zipCode || null;
        if (body.avatar !== undefined) updateData.avatar = body.avatar || null;
        if (body.website !== undefined) {
          // Validar e normalizar website
          let website = body.website?.trim() || null;
          if (website) {
            // ✅ Aceita URLs que começam com www (ex: www.instagram.com)
            // ✅ Aceita URLs com protocolo (ex: https://seusite.com.br)
            // ✅ Aceita URLs sem protocolo nem www (ex: instagram.com)
            
            // Se não começa com http:// ou https://, adiciona https://
            if (!website.match(/^https?:\/\//i)) {
              // Se começa com www., adiciona https:// antes
              if (website.match(/^www\./i)) {
                website = 'https://' + website;
              } else {
                // Se não começa com www nem protocolo, adiciona https://
                website = 'https://' + website;
              }
            }
            
            // Valida se é uma URL válida após normalização
            try {
              const url = new URL(website);
              // Verifica se tem um domínio válido
              if (!url.hostname || url.hostname.length < 3) {
                throw new Error('Domínio inválido');
              }
              // Usa a URL normalizada
              website = url.toString();
            } catch {
              return NextResponse.json(
                { error: 'Website deve ser uma URL válida (ex: https://seusite.com.br ou www.seusite.com)' },
                { status: 400 }
              );
            }
            
            // Limitar tamanho (500 caracteres)
            if (website.length > 500) {
              return NextResponse.json(
                { error: 'Website muito longo. Máximo de 500 caracteres.' },
                { status: 400 }
              );
            }
          }
          updateData.website = website;
        }

        // Atualizar o usuário
        const updatedUser = await prisma.user.update({
            where: { id: user.id },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                companyName: true,
                bio: true,
                address: true,
                city: true,
                state: true,
                zipCode: true,
                avatar: true,
                website: true,
                role: true,
                updatedAt: true,
            },
        });

        return NextResponse.json({
            id: updatedUser.id,
            name: updatedUser.name,
            email: updatedUser.email,
            phone: updatedUser.phone || '',
            companyName: updatedUser.companyName || '',
            bio: updatedUser.bio || '',
            address: updatedUser.address || '',
            city: updatedUser.city || '',
            state: updatedUser.state || '',
            zipCode: updatedUser.zipCode || '',
            avatar: updatedUser.avatar || '',
            website: updatedUser.website || '',
        }, { status: 200 });
    } catch (error: any) {
        console.error('PUT /api/profile/client ERROR:', error);

        if (error.code === 'P2002') {
            return NextResponse.json(
                { error: 'Email já está em uso por outro usuário' },
                { status: 400 }
            );
        }

        if (error.code === 'P2000') {
            return NextResponse.json(
                { error: 'Um ou mais campos excedem o tamanho máximo permitido.' },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { error: error.message || 'Erro ao atualizar perfil do cliente.' },
            { status: 500 }
        );
    }
}
