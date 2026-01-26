import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// GET - Buscar perfil do freelancer autenticado
export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        console.log('🔍 [PROFILE FREELANCER] Buscando perfil para ID:', session.user.id);

        // Buscar o usuário pelo ID (mais confiável que email, pois não muda)
        const user = await prisma.user.findUnique({
            where: { id: parseInt(session.user.id as string) },
        });

        if (!user) {
            console.log('❌ [PROFILE FREELANCER] Usuário não encontrado');
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        console.log('👤 [PROFILE FREELANCER] Usuário encontrado:', { id: user.id, email: user.email, role: user.role });

        // Verificar se é um freelancer (pode ser PRESTADOR ou FREELANCER)
        if (user.role !== 'PRESTADOR' && user.role !== 'FREELANCER') {
            console.log('❌ [PROFILE FREELANCER] Usuário não é PRESTADOR/FREELANCER. Role:', user.role);
            return NextResponse.json(
                { error: 'Acesso negado. Apenas freelancers podem acessar este perfil.' },
                { status: 403 }
            );
        }

        // Buscar prestador pelo userId
        const prestador = await prisma.prestador.findUnique({
            where: { userId: user.id },
        });

        // Buscar estatísticas do freelancer
        let totalWorks = 0;
        let completedWorks = 0;
        
        if (prestador) {
            totalWorks = await prisma.work.count({
                where: { freelancerId: prestador.id },
            });

            completedWorks = await prisma.work.count({
                where: {
                    freelancerId: prestador.id,
                    status: 'CONCLUIDA',
                },
            });
        }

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
            equipments: prestador?.equipamento || '',
            createdAt: user.createdAt,
            stats: {
                totalWorks,
                completedWorks,
                totalInvoices,
            },
        }, { status: 200 });
    } catch (error) {
        console.error('GET /api/profile/freelancer ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar perfil do freelancer.' },
            { status: 500 }
        );
    }
}

// PUT - Atualizar perfil do freelancer autenticado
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

        // Verificar se é um freelancer
        if (user.role !== 'PRESTADOR' && user.role !== 'FREELANCER') {
            return NextResponse.json(
                { error: 'Acesso negado. Apenas freelancers podem atualizar este perfil.' },
                { status: 403 }
            );
        }

        // Buscar prestador pelo userId
        const prestador = await prisma.prestador.findUnique({
            where: { userId: user.id },
        });

        const body = await req.json();

        // Preparar dados para atualização do User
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
            // Validar e limpar website
            const website = body.website?.trim() || null;
            if (website) {
                // Validar formato de URL
                try {
                    new URL(website);
                } catch {
                    return NextResponse.json(
                        { error: 'Website deve ser uma URL válida' },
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

        // Preparar dados para atualização do Prestador
        const prestadorData: any = {};
        if (body.equipments !== undefined) prestadorData.equipamento = body.equipments || null;

        // Atualizar User e Prestador em uma transação
        const updated = await prisma.$transaction(async (tx) => {
            // Atualizar User
            const updatedUser = await tx.user.update({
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

            // Atualizar Prestador se houver dados e se existir
            if (prestador && Object.keys(prestadorData).length > 0) {
                await tx.prestador.update({
                    where: { id: prestador.id },
                    data: prestadorData,
                });
            }

            return updatedUser;
        });

        // Buscar equipamentos atualizados
        let equipments = '';
        if (prestador) {
            const updatedPrestador = await prisma.prestador.findUnique({
                where: { id: prestador.id },
                select: { equipamento: true },
            });
            equipments = updatedPrestador?.equipamento || '';
        }

        return NextResponse.json({
            id: updated.id,
            name: updated.name,
            email: updated.email,
            phone: updated.phone || '',
            companyName: updated.companyName || '',
            bio: updated.bio || '',
            address: updated.address || '',
            city: updated.city || '',
            state: updated.state || '',
            zipCode: updated.zipCode || '',
            avatar: updated.avatar || '',
            website: updated.website || '',
            equipments: equipments,
        }, { status: 200 });
    } catch (error: any) {
        console.error('PUT /api/profile/freelancer ERROR:', error);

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
            { error: error.message || 'Erro ao atualizar perfil do freelancer.' },
            { status: 500 }
        );
    }
}
