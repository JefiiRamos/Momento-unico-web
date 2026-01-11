import { bucket } from '@/lib/firebase-admin';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '../../auth/[...nextauth]/route';

export const runtime = 'nodejs';

/* =========================================================
   ✅ PUT - ATUALIZAR NOTA FISCAL
========================================================= */
export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    console.log('✅ [PUT /api/invoices/:id] Iniciando request');

    try {
        const { id } = await params;
        const invoiceId = parseInt(id);

        const session = await getServerSession(authOptions);

        if (!session || !session.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true, role: true },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }
        if (isNaN(invoiceId)) {
            return NextResponse.json(
                { error: 'ID inválido' },
                { status: 400 }
            );
        }

        // Verificar se a nota fiscal existe
        const existingInvoice = await prisma.invoice.findUnique({
            where: { id: invoiceId },
        });

        if (!existingInvoice) {
            return NextResponse.json(
                { error: 'Nota fiscal não encontrada' },
                { status: 404 }
            );
        }

        // Verificar permissão (admin ou dono da nota)
        const isAdmin = user.role === 'ADMIN';
        if (!isAdmin && existingInvoice.userId !== user.id) {
            return NextResponse.json(
                { error: 'Não autorizado' },
                { status: 403 }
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
        const status = formData.get('status') as string | null;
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

        let fileUrl = existingInvoice.fileUrl;
        let fileName = existingInvoice.fileName;
        let fileMime = existingInvoice.fileMime;

        // Se um novo arquivo foi enviado, fazer upload
        if (file && file.size > 0) {
            console.log('☁️ Iniciando upload de novo arquivo no Firebase...');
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
        }

        // Validar status
        const validStatus = status && ['PAGA', 'PENDENTE', 'CANCELADA'].includes(status)
            ? status
            : existingInvoice.status;

        const updatedInvoice = await prisma.invoice.update({
            where: { id: invoiceId },
            data: {
                client: clientName,
                clientDoc: clientDoc || null,
                description: serviceDescription || null,
                issueDate: issueDateObj,
                amount,
                status: validStatus,
                fileUrl,
                fileName,
                fileMime,
            },
        });

        console.log('✅ Nota fiscal atualizada com sucesso:', updatedInvoice);

        return NextResponse.json({ invoice: updatedInvoice }, { status: 200 });
    } catch (error) {
        console.error('❌ [PUT /api/invoices/:id] ERRO FATAL:', error);
        return NextResponse.json(
            { error: 'Erro ao atualizar nota fiscal' },
            { status: 500 }
        );
    }
}

/* =========================================================
   ✅ DELETE - EXCLUIR NOTA FISCAL
========================================================= */
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    console.log('✅ [DELETE /api/invoices/:id] Iniciando request');

    try {
        const { id } = await params;
        const invoiceId = parseInt(id);

        const session = await getServerSession(authOptions);

        if (!session || !session.user?.email) {
            return NextResponse.json(
                { error: 'Não autenticado' },
                { status: 401 }
            );
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true, role: true },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Usuário não encontrado' },
                { status: 404 }
            );
        }
        if (isNaN(invoiceId)) {
            return NextResponse.json(
                { error: 'ID inválido' },
                { status: 400 }
            );
        }

        // Verificar se a nota fiscal existe
        const existingInvoice = await prisma.invoice.findUnique({
            where: { id: invoiceId },
        });

        if (!existingInvoice) {
            return NextResponse.json(
                { error: 'Nota fiscal não encontrada' },
                { status: 404 }
            );
        }

        // Verificar permissão (admin ou dono da nota)
        const isAdmin = user.role === 'ADMIN';
        if (!isAdmin && existingInvoice.userId !== user.id) {
            return NextResponse.json(
                { error: 'Não autorizado' },
                { status: 403 }
            );
        }

        await prisma.invoice.delete({
            where: { id: invoiceId },
        });

        console.log('✅ Nota fiscal excluída com sucesso');

        return NextResponse.json(
            { message: 'Nota fiscal excluída com sucesso' },
            { status: 200 }
        );
    } catch (error) {
        console.error('❌ [DELETE /api/invoices/:id] ERRO FATAL:', error);
        return NextResponse.json(
            { error: 'Erro ao excluir nota fiscal' },
            { status: 500 }
        );
    }
}
