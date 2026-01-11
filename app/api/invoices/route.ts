import { bucket } from '@/lib/firebase-admin';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '../auth/[...nextauth]/route';

export const runtime = 'nodejs';

/* =========================================================
   ✅ GET - LISTAR NOTAS FISCAIS DO USUÁRIO LOGADO
========================================================= */
export async function GET(req: Request) {
    console.log('✅ [GET /api/invoices] Iniciando request');

    try {
        console.log('🔐 Buscando sessão...');
        const session = await getServerSession(authOptions);
        console.log('✅ Sessão:', session);

        if (!session || !session.user?.email) {
            console.warn('⚠️ Usuário não autenticado');
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const email = session.user.email;
        console.log('📧 Email do usuário:', email);

        // 👇 Buscar usuário no banco para verificar role
        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true, role: true },
        });

        console.log('✅ Usuário encontrado:', user);

        if (!user) {
            console.warn('⚠️ Usuário não encontrado');
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        // 👇 MODO ADMIN: se for ADMIN, busca tudo
        const isAdmin = user.role === 'ADMIN';

        console.log('👑 É admin?', isAdmin);

        let userIdFilter: number | null = null;

        if (!isAdmin) {
            userIdFilter = user.id;
        } else {
            console.log('👑 Usuário admin detectado, buscando TODAS as notas fiscais');
        }

        console.log('📦 Modelos Prisma disponíveis:', Object.keys(prisma));

        console.log('📄 Buscando notas fiscais...');
        const invoices = await prisma.invoice.findMany({
            where: isAdmin
                ? {} // admin vê tudo
                : { userId: userIdFilter! }, // usuário comum vê só as dele
            orderBy: { issueDate: 'desc' },
        });

        console.log(`✅ ${invoices.length} nota(s) encontrada(s)`);

        const formatted = invoices.map((invoice) => ({
            id: invoice.id,
            number: invoice.number,
            client: invoice.client,
            date: invoice.issueDate,
            value: invoice.amount,
            status: invoice.status,
            fileUrl: invoice.fileUrl,
            fileName: invoice.fileName,
        }));

        console.log('✅ [GET /api/invoices] Finalizado com sucesso');

        return NextResponse.json({ invoices: formatted }, { status: 200 });
    } catch (error) {
        console.error('❌ [GET /api/invoices] ERRO FATAL:', error);
        return NextResponse.json(
            { error: 'Erro ao carregar notas fiscais' },
            { status: 500 }
        );
    }
}

/* =========================================================
   ✅ POST - CRIAR NOTA FISCAL + UPLOAD PARA FIREBASE
========================================================= */
export async function POST(req: NextRequest) {
    console.log('✅ [POST /api/invoices] Iniciando request');

    try {
        console.log('🔐 Buscando sessão...');
        const session = await getServerSession(authOptions);
        console.log('✅ Sessão:', session);

        if (!session || !session.user?.email) {
            console.warn('⚠️ Usuário não autenticado');
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const email = session.user.email;
        console.log('📧 Email do usuário:', email);

        console.log('👤 Buscando usuário no banco...');
        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });

        console.log('✅ Usuário encontrado:', user);

        if (!user) {
            console.warn('⚠️ Usuário não encontrado');
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        console.log('📋 Lendo FormData...');
        const formData = await req.formData();

        const clientName = formData.get('clientName') as string | null;
        const clientDoc = formData.get('clientDoc') as string | null;
        const serviceDescription = formData.get('serviceDescription') as
            | string
            | null;
        const value = formData.get('value') as string | null;
        const issueDate = formData.get('issueDate') as string | null;
        const file = formData.get('invoiceFile') as File | null;

        console.log('📥 Dados recebidos:', {
            clientName,
            clientDoc,
            serviceDescription,
            value,
            issueDate,
            hasFile: !!file,
            fileName: file?.name,
            fileType: file?.type,
        });

        if (!clientName || !value || !issueDate) {
            console.warn('⚠️ Campos obrigatórios faltando');
            return NextResponse.json(
                { error: 'Campos obrigatórios não preenchidos' },
                { status: 400 }
            );
        }

        const amount = parseFloat(value);
        if (Number.isNaN(amount)) {
            console.warn('⚠️ Valor inválido:', value);
            return NextResponse.json(
                { error: 'Valor inválido' },
                { status: 400 }
            );
        }

        const issueDateObj = new Date(issueDate);
        if (Number.isNaN(issueDateObj.getTime())) {
            console.warn('⚠️ Data inválida:', issueDate);
            return NextResponse.json(
                { error: 'Data de emissão inválida' },
                { status: 400 }
            );
        }

        console.log('🔢 Buscando última nota...');
        // Buscar a última nota fiscal globalmente (não apenas do usuário)
        // porque o campo 'number' é único em toda a tabela
        const lastInvoice = await prisma.invoice.findFirst({
            orderBy: { id: 'desc' },
            select: { id: true },
        });

        console.log('✅ Última nota encontrada:', lastInvoice);

        const nextNumber = (lastInvoice?.id ?? 0) + 1;
        const number = `NF-${String(nextNumber).padStart(3, '0')}`;
        console.log('✅ Número gerado:', number);

        let fileUrl: string | null = null;
        let fileName: string | null = null;
        let fileMime: string | null = null;

        if (file) {
            console.log('☁️ Iniciando upload no Firebase...');
            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);

            const originalName = file.name || 'nota-fiscal';
            const ext = originalName.includes('.')
                ? originalName.split('.').pop()
                : 'pdf';

            const path = `invoices/${user.id}/${Date.now()}-${Math.random()
                .toString(36)
                .slice(2)}.${ext}`;

            const gcsFile = bucket.file(path);

            await gcsFile.save(buffer, {
                contentType: file.type || 'application/pdf',
                public: true,
                resumable: false,
            });

            fileUrl = `https://storage.googleapis.com/${bucket.name}/${path}`;
            fileName = originalName;
            fileMime = file.type || 'application/pdf';

            console.log('✅ Upload concluído:', fileUrl);
        } else {
            console.log('ℹ️ Nenhum arquivo enviado');
        }

        console.log('💾 Salvando nota fiscal no banco...');
        const invoice = await prisma.invoice.create({
            data: {
                number,
                client: clientName,
                clientDoc: clientDoc || null,
                description: serviceDescription || null,
                issueDate: issueDateObj,
                amount,
                status: 'PENDENTE',
                userId: user.id,
                fileUrl,
                fileName,
                fileMime,
            },
        });

        console.log('✅ Nota fiscal criada com sucesso:', invoice);

        return NextResponse.json({ invoice }, { status: 201 });
    } catch (error) {
        console.error('❌ [POST /api/invoices] ERRO FATAL:', error);
        return NextResponse.json(
            { error: 'Erro ao criar nota fiscal' },
            { status: 500 }
        );
    }
}
