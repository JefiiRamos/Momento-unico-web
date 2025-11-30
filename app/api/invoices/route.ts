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
    try {
        const session = await getServerSession(authOptions);

        if (!session || !session.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const email = session.user.email;

        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        const invoices = await prisma.invoice.findMany({
            where: { userId: user.id },
            orderBy: { issueDate: 'desc' },
        });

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

        return NextResponse.json({ invoices: formatted }, { status: 200 });
    } catch (error) {
        console.error('GET /api/invoices ERROR:', error);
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
    try {
        const session = await getServerSession(authOptions);

        if (!session || !session.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const email = session.user.email;

        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }

        const formData = await req.formData();

        const clientName = formData.get('clientName') as string | null;
        const clientDoc = formData.get('clientDoc') as string | null;
        const serviceDescription = formData.get('serviceDescription') as
            | string
            | null;
        const value = formData.get('value') as string | null;
        const issueDate = formData.get('issueDate') as string | null;
        const file = formData.get('invoiceFile') as File | null;

        if (!clientName || !value || !issueDate) {
            return NextResponse.json(
                { error: 'Campos obrigatórios não preenchidos' },
                { status: 400 }
            );
        }

        const amount = parseFloat(value);
        if (Number.isNaN(amount)) {
            return NextResponse.json(
                { error: 'Valor inválido' },
                { status: 400 }
            );
        }

        const issueDateObj = new Date(issueDate);
        if (Number.isNaN(issueDateObj.getTime())) {
            return NextResponse.json(
                { error: 'Data de emissão inválida' },
                { status: 400 }
            );
        }

        /* =========================
           🔢 GERA NÚMERO DA NOTA
        ========================= */
        const lastInvoice = await prisma.invoice.findFirst({
            where: { userId: user.id },
            orderBy: { id: 'desc' },
            select: { id: true },
        });

        const nextNumber = (lastInvoice?.id ?? 0) + 1;
        const number = `NF-${String(nextNumber).padStart(3, '0')}`;

        /* =========================
           ☁️ UPLOAD NO FIREBASE
        ========================= */
        let fileUrl: string | null = null;
        let fileName: string | null = null;
        let fileMime: string | null = null;

        if (file) {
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
        }

        /* =========================
           💾 SALVA NO BANCO
        ========================= */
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

        return NextResponse.json({ invoice }, { status: 201 });
    } catch (error) {
        console.error('POST /api/invoices ERROR:', error);
        return NextResponse.json(
            { error: 'Erro ao criar nota fiscal' },
            { status: 500 }
        );
    }
}
