'use client';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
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
import Sidebarclient from '../sidebarclient/page';

type InvoiceStatus = 'PAGA' | 'PENDENTE' | 'CANCELADA' | string;

interface Invoice {
    id: number;
    number: string;
    client: string;
    date: string; // vem da API como string (ISO)
    value: number;
    status: InvoiceStatus;
}

export default function NotaFiscalFreelaPage() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchNumber, setSearchNumber] = useState('');
    const [dateFilter, setDateFilter] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function loadInvoices() {
            try {
                setLoading(true);
                setError(null);

                const res = await fetch('/api/invoices', {
                    method: 'GET',
                });

                if (!res.ok) {
                    throw new Error('Erro ao carregar notas fiscais');
                }

                const data = await res.json();
                setInvoices(data.invoices || []);
            } catch (err: any) {
                console.error('Erro ao buscar notas fiscais:', err);
                setError('Não foi possível carregar suas notas fiscais.');
            } finally {
                setLoading(false);
            }
        }

        loadInvoices();
    }, []);

    const filteredInvoices = useMemo(() => {
        return invoices.filter((invoice) => {
            const matchesNumber =
                !searchNumber ||
                invoice.number
                    .toLowerCase()
                    .includes(searchNumber.toLowerCase());

            const matchesDate =
                !dateFilter ||
                format(new Date(invoice.date), 'yyyy-MM-dd') === dateFilter;

            return matchesNumber && matchesDate;
        });
    }, [invoices, searchNumber, dateFilter]);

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

    const statusClass = (status: InvoiceStatus) => {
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

    const formatCurrency = (value: number) =>
        new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        }).format(value);

    const formatDateBr = (dateString: string) => {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '-';
        return format(date, 'dd/MM/yyyy', { locale: ptBR });
    };

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarclient />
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
                </div>

                {/* Lista de notas fiscais */}
                <Card>
                    <CardHeader>
                        <CardTitle>Histórico de Emissões</CardTitle>
                        <CardDescription>
                            Visualize e gerencie todas as suas notas fiscais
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
                                            className="text-center py-6"
                                        >
                                            Carregando notas fiscais...
                                        </TableCell>
                                    </TableRow>
                                ) : filteredInvoices.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="text-center py-6 text-muted-foreground"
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
                                                className={statusClass(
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
                                                        <DropdownMenuItem>
                                                            Ver detalhes
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem>
                                                            Baixar PDF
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
