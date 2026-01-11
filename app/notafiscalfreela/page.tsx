'use client';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { MoreHorizontal, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Sidebarfreela from '../sidebarfreela/page';

type InvoiceStatus = 'PAGA' | 'PENDENTE' | 'CANCELADA' | string;

interface Invoice {
    id: number;
    number: string;
    client: string;
    date: string;
    value: number;
    status: InvoiceStatus;
}

export default function NotaFiscalFreelaPage() {
    const [clientName, setClientName] = useState('');
    const [clientDoc, setClientDoc] = useState('');
    const [serviceDescription, setServiceDescription] = useState('');
    const [value, setValue] = useState('');
    const [issueDate, setIssueDate] = useState('');
    const [invoiceFile, setInvoiceFile] = useState<File | null>(null);

    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [searchNumber, setSearchNumber] = useState('');
    const [dateFilter, setDateFilter] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [modalOpen, setModalOpen] = useState(false); // ✅ CONTROLE DA MODAL

    // 🔁 GET /api/invoices
    useEffect(() => {
        async function loadInvoices() {
            try {
                setLoading(true);
                setError(null);

                const res = await fetch('/api/invoices');
                if (!res.ok) throw new Error('Erro ao carregar notas fiscais');

                const data = await res.json();
                setInvoices(data.invoices || []);
            } catch (err: any) {
                console.error(err);
                setError('Não foi possível carregar suas notas fiscais.');
            } finally {
                setLoading(false);
            }
        }

        loadInvoices();
    }, []);

    const filteredInvoices = useMemo(
        () =>
            invoices.filter((invoice) => {
                const matchesNumber =
                    !searchNumber ||
                    invoice.number
                        .toLowerCase()
                        .includes(searchNumber.toLowerCase());

                const matchesDate =
                    !dateFilter ||
                    new Date(invoice.date).toISOString().slice(0, 10) ===
                        dateFilter;

                return matchesNumber && matchesDate;
            }),
        [invoices, searchNumber, dateFilter]
    );

    const formatStatusClass = (status: InvoiceStatus) => {
        switch (status) {
            case 'PAGA':
                return 'text-green-500';
            case 'PENDENTE':
                return 'text-yellow-500';
            case 'CANCELADA':
                return 'text-red-500';
            default:
                return 'text-muted-foreground';
        }
    };

    const formatStatusLabel = (status: InvoiceStatus) => {
        switch (status) {
            case 'PAGA':
                return 'Paga';
            case 'PENDENTE':
                return 'Pendente';
            case 'CANCELADA':
                return 'Cancelada';
            default:
                return status;
        }
    };

    const formatCurrency = (value: number) =>
        new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        }).format(value);

    const formatDateBr = (dateString: string) => {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '-';
        return date.toLocaleDateString('pt-BR');
    };

    // ✅ POST /api/invoices + FECHAR MODAL NO FINALLY
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setSubmitting(true);

            const formData = new FormData();
            formData.append('clientName', clientName);
            formData.append('clientDoc', clientDoc);
            formData.append('serviceDescription', serviceDescription);
            formData.append('value', value);
            formData.append('issueDate', issueDate);
            if (invoiceFile) formData.append('invoiceFile', invoiceFile);

            const res = await fetch('/api/invoices', {
                method: 'POST',
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data?.error || 'Erro ao emitir nota fiscal');
            }

            setInvoices((prev) => [
                {
                    id: data.invoice.id,
                    number: data.invoice.number,
                    client: data.invoice.client,
                    date: data.invoice.issueDate,
                    value: data.invoice.amount,
                    status: data.invoice.status,
                },
                ...prev,
            ]);

            toast.success('Nota Fiscal emitida com sucesso!');

            setClientName('');
            setClientDoc('');
            setServiceDescription('');
            setValue('');
            setIssueDate('');
            setInvoiceFile(null);
        } catch (err: any) {
            console.error(err);
            toast.error(err.message || 'Erro ao emitir nota fiscal.');
        } finally {
            setSubmitting(false);
            setModalOpen(false); // ✅ FECHA A MODAL AQUI
        }
    };

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarfreela />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <h1 className="text-3xl font-bold text-foreground text-center">
                    Minhas Notas Fiscais
                </h1>

                {/* Barra de ações */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Pesquisar por número..."
                                className="pl-10 w-full sm:w-auto"
                                value={searchNumber}
                                onChange={(e) =>
                                    setSearchNumber(e.target.value)
                                }
                            />
                        </div>
                        <Input
                            type="date"
                            className="w-full sm:w-auto"
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                        />
                    </div>

                    {/* ✅ MODAL CONTROLADA */}
                    <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                        <DialogTrigger asChild>
                            <Button>Incluir Nota Fiscal</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-2xl">
                            <DialogHeader>
                                <DialogTitle>
                                    Emitir Nova Nota Fiscal
                                </DialogTitle>
                            </DialogHeader>

                            <form
                                onSubmit={handleSubmit}
                                className="grid gap-6 py-4"
                            >
                                <div className="grid gap-2">
                                    <Label>Nome do Cliente</Label>
                                    <Input
                                        value={clientName}
                                        onChange={(e) =>
                                            setClientName(e.target.value)
                                        }
                                        required
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label>CNPJ/CPF (opcional)</Label>
                                    <Input
                                        value={clientDoc}
                                        onChange={(e) =>
                                            setClientDoc(e.target.value)
                                        }
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label>Descrição</Label>
                                    <Textarea
                                        value={serviceDescription}
                                        onChange={(e) =>
                                            setServiceDescription(
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label>Anexo (PDF/XML)</Label>
                                    <Input
                                        type="file"
                                        accept=".pdf,.xml"
                                        onChange={(e) =>
                                            setInvoiceFile(
                                                e.target.files?.[0] || null
                                            )
                                        }
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="grid gap-2">
                                        <Label>Valor</Label>
                                        <Input
                                            type="number"
                                            value={value}
                                            onChange={(e) =>
                                                setValue(e.target.value)
                                            }
                                            required
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label>Data</Label>
                                        <Input
                                            type="date"
                                            value={issueDate}
                                            onChange={(e) =>
                                                setIssueDate(e.target.value)
                                            }
                                            required
                                        />
                                    </div>
                                </div>

                                <Button type="submit" disabled={submitting}>
                                    {submitting ? 'Emitindo...' : 'Emitir Nota'}
                                </Button>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Tabela */}
                <Card>
                    <CardHeader>
                        <CardTitle>Histórico</CardTitle>
                        <CardDescription>
                            Visualize todas as notas fiscais.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <p className="text-center">Carregando...</p>
                        ) : filteredInvoices.length === 0 ? (
                            <p className="text-center text-muted-foreground">
                                Nenhuma nota encontrada
                            </p>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Número</TableHead>
                                        <TableHead>Cliente</TableHead>
                                        <TableHead>Data</TableHead>
                                        <TableHead>Valor</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead />
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredInvoices.map((invoice) => (
                                        <TableRow key={invoice.id}>
                                            <TableCell>
                                                {invoice.number}
                                            </TableCell>
                                            <TableCell>
                                                {invoice.client}
                                            </TableCell>
                                            <TableCell>
                                                {formatDateBr(invoice.date)}
                                            </TableCell>
                                            <TableCell>
                                                {formatCurrency(invoice.value)}
                                            </TableCell>
                                            <TableCell
                                                className={formatStatusClass(
                                                    invoice.status
                                                )}
                                            >
                                                {formatStatusLabel(
                                                    invoice.status
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <MoreHorizontal />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>

                <ToastContainer />
            </main>
        </div>
    );
}
