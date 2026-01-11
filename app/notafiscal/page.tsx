'use client';

import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { MoreHorizontal, Search } from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Sidebar from '../sidebar/page';

type InvoiceStatus = 'PAGA' | 'PENDENTE' | 'CANCELADA' | string;

interface Invoice {
    id: number;
    number: string;
    client: string;
    date: string; // issueDate vindo da API
    value: number;
    status: InvoiceStatus;
    fileUrl?: string | null;
    fileName?: string | null;
}

export default function NotaFiscalFreelaPage() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [searchNumber, setSearchNumber] = useState('');
    const [dateFilter, setDateFilter] = useState('');

    // 🔁 Carrega notas fiscais da API
    useEffect(() => {
        async function loadInvoices() {
            try {
                setLoading(true);
                setError(null);

                const res = await fetch('/api/invoices', { method: 'GET' });

                if (!res.ok) {
                    throw new Error('Erro ao carregar notas fiscais');
                }

                const data = await res.json();
                setInvoices(data.invoices || []);
            } catch (err: any) {
                console.error('Erro ao buscar notas fiscais:', err);
                setError('Não foi possível carregar as notas fiscais.');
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

    const handleOpenInvoice = (invoice: Invoice) => {
        if (!invoice.fileUrl) {
            toast.error('Esta nota fiscal não possui arquivo anexado.');
            return;
        }
        window.open(invoice.fileUrl, '_blank');
    };

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebar />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <ToastContainer position="top-right" autoClose={3000} />

                <h1 className="text-3xl font-bold text-foreground text-center">
                    Notas Fiscais
                </h1>

                {/* Barra de filtros */}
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
                    {/* 🔹 sem botão de adicionar nota fiscal */}
                </div>

                {/* Lista de notas */}
                <Card>
                    <CardHeader>
                        <CardTitle>Histórico de Emissões</CardTitle>
                        <CardDescription>
                            Visualize e gerencie todas as notas fiscais
                            emitidas.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {error && (
                            <div className="mb-4 text-sm text-red-500">
                                {error}
                            </div>
                        )}

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Número</TableHead>
                                    <TableHead>Cliente</TableHead>
                                    <TableHead>Data</TableHead>
                                    <TableHead>Valor</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>
                                        <span className="sr-only">Ações</span>
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="py-6 text-center"
                                        >
                                            Carregando notas fiscais...
                                        </TableCell>
                                    </TableRow>
                                ) : filteredInvoices.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="py-6 text-center text-muted-foreground"
                                        >
                                            Nenhuma nota fiscal encontrada.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredInvoices.map((invoice) => (
                                        <TableRow key={invoice.id}>
                                            <TableCell className="font-medium">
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
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger
                                                        asChild
                                                    >
                                                        <Button
                                                            variant="ghost"
                                                            className="h-8 w-8 p-0"
                                                        >
                                                            <span className="sr-only">
                                                                Abrir menu
                                                            </span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>
                                                            Ações
                                                        </DropdownMenuLabel>

                                                        {/* 👇 Abre o arquivo da NF */}
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                handleOpenInvoice(
                                                                    invoice
                                                                )
                                                            }
                                                            disabled={
                                                                !invoice.fileUrl
                                                            }
                                                        >
                                                            Ver Nota Fiscal
                                                        </DropdownMenuItem>

                                                        {invoice.fileUrl && (
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    handleOpenInvoice(
                                                                        invoice
                                                                    )
                                                                }
                                                            >
                                                                Baixar Arquivo
                                                            </DropdownMenuItem>
                                                        )}

                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem className="text-red-500">
                                                            Excluir
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
