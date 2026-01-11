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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { MoreHorizontal, Search, Plus, AlertTriangle, Trash2 } from 'lucide-react';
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
    clientDoc?: string | null;
    description?: string | null;
}

export default function NotaFiscalFreelaPage() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [searchNumber, setSearchNumber] = useState('');
    const [dateFilter, setDateFilter] = useState('');

    // Estados do modal e formulário
    const [modalOpen, setModalOpen] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
    const [submitting, setSubmitting] = useState(false);

    // Estados do modal de confirmação de exclusão
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Estados do formulário
    const [clientName, setClientName] = useState('');
    const [clientDoc, setClientDoc] = useState('');
    const [serviceDescription, setServiceDescription] = useState('');
    const [value, setValue] = useState('');
    const [issueDate, setIssueDate] = useState('');
    const [status, setStatus] = useState<InvoiceStatus>('PENDENTE');
    const [invoiceFile, setInvoiceFile] = useState<File | null>(null);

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

    const handleOpenCreateModal = () => {
        setEditingInvoice(null);
        setClientName('');
        setClientDoc('');
        setServiceDescription('');
        setValue('');
        setIssueDate('');
        setStatus('PENDENTE');
        setInvoiceFile(null);
        setModalOpen(true);
    };

    const handleOpenEditModal = (invoice: Invoice) => {
        setEditingInvoice(invoice);
        setClientName(invoice.client);
        setClientDoc(invoice.clientDoc || '');
        setServiceDescription(invoice.description || '');
        setValue(invoice.value.toString());
        setIssueDate(new Date(invoice.date).toISOString().split('T')[0]);
        setStatus(invoice.status);
        setInvoiceFile(null);
        setModalOpen(true);
    };

    const handleCloseModal = () => {
        setModalOpen(false);
        setEditingInvoice(null);
        setClientName('');
        setClientDoc('');
        setServiceDescription('');
        setValue('');
        setIssueDate('');
        setStatus('PENDENTE');
        setInvoiceFile(null);
    };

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
            formData.append('status', status);
            if (invoiceFile) formData.append('invoiceFile', invoiceFile);

            const url = editingInvoice
                ? `/api/invoices/${editingInvoice.id}`
                : '/api/invoices';
            const method = editingInvoice ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data?.error || 'Erro ao salvar nota fiscal');
            }

            if (editingInvoice) {
                // Atualizar na lista
                setInvoices((prev) =>
                    prev.map((inv) =>
                        inv.id === editingInvoice.id
                            ? {
                                  id: inv.id,
                                  number: inv.number,
                                  client: data.invoice.client,
                                  date: data.invoice.issueDate,
                                  value: data.invoice.amount,
                                  status: data.invoice.status,
                                  fileUrl: data.invoice.fileUrl,
                                  fileName: data.invoice.fileName,
                                  clientDoc: data.invoice.clientDoc,
                                  description: data.invoice.description,
                              }
                            : inv
                    )
                );
                toast.success('Nota fiscal atualizada com sucesso!');
            } else {
                // Adicionar na lista
                setInvoices((prev) => [
                    {
                        id: data.invoice.id,
                        number: data.invoice.number,
                        client: data.invoice.client,
                        date: data.invoice.issueDate,
                        value: data.invoice.amount,
                        status: data.invoice.status,
                        fileUrl: data.invoice.fileUrl,
                        fileName: data.invoice.fileName,
                        clientDoc: data.invoice.clientDoc,
                        description: data.invoice.description,
                    },
                    ...prev,
                ]);
                toast.success('Nota fiscal criada com sucesso!');
            }

            handleCloseModal();
        } catch (err: any) {
            console.error(err);
            toast.error(err.message || 'Erro ao salvar nota fiscal.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteClick = (invoice: Invoice) => {
        setInvoiceToDelete(invoice);
        setDeleteConfirmOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!invoiceToDelete) return;

        try {
            setDeleting(true);
            const res = await fetch(`/api/invoices/${invoiceToDelete.id}`, {
                method: 'DELETE',
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data?.error || 'Erro ao excluir nota fiscal');
            }

            setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceToDelete.id));
            toast.success('Nota fiscal excluída com sucesso!');
            setDeleteConfirmOpen(false);
            setInvoiceToDelete(null);
        } catch (err: any) {
            console.error(err);
            toast.error(err.message || 'Erro ao excluir nota fiscal.');
        } finally {
            setDeleting(false);
        }
    };

    const handleDeleteCancel = () => {
        setDeleteConfirmOpen(false);
        setInvoiceToDelete(null);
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
                    <Button onClick={handleOpenCreateModal}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nova Nota Fiscal
                    </Button>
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
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                handleOpenEditModal(
                                                                    invoice
                                                                )
                                                            }
                                                        >
                                                            Editar
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="text-red-500"
                                                            onClick={() =>
                                                                handleDeleteClick(
                                                                    invoice
                                                                )
                                                            }
                                                        >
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

                {/* Modal de Criar/Editar Nota Fiscal */}
                <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                    <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>
                                {editingInvoice
                                    ? 'Editar Nota Fiscal'
                                    : 'Nova Nota Fiscal'}
                            </DialogTitle>
                        </DialogHeader>

                        <form onSubmit={handleSubmit} className="grid gap-6 py-4">
                            <div className="grid gap-2">
                                <Label>Nome do Cliente *</Label>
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
                                <Label>Descrição do Serviço (opcional)</Label>
                                <Textarea
                                    value={serviceDescription}
                                    onChange={(e) =>
                                        setServiceDescription(e.target.value)
                                    }
                                    rows={3}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label>Valor *</Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={value}
                                        onChange={(e) =>
                                            setValue(e.target.value)
                                        }
                                        required
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label>Data de Emissão *</Label>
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

                            <div className="grid gap-2">
                                <Label>Status *</Label>
                                <Select
                                    value={status}
                                    onValueChange={(value) =>
                                        setStatus(value as InvoiceStatus)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="PENDENTE">
                                            Pendente
                                        </SelectItem>
                                        <SelectItem value="PAGA">Paga</SelectItem>
                                        <SelectItem value="CANCELADA">
                                            Cancelada
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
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
                                {editingInvoice?.fileName && (
                                    <p className="text-xs text-muted-foreground">
                                        Arquivo atual: {editingInvoice.fileName}
                                        {invoiceFile && ' (será substituído)'}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleCloseModal}
                                    disabled={submitting}
                                >
                                    Cancelar
                                </Button>
                                <Button type="submit" disabled={submitting}>
                                    {submitting
                                        ? 'Salvando...'
                                        : editingInvoice
                                          ? 'Salvar Alterações'
                                          : 'Criar Nota Fiscal'}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Modal de Confirmação de Exclusão */}
                <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
                                    <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
                                </div>
                                <div className="flex-1">
                                    <DialogTitle className="text-xl">
                                        Confirmar Exclusão
                                    </DialogTitle>
                                    <DialogDescription className="mt-2">
                                        Esta ação não pode ser desfeita.
                                    </DialogDescription>
                                </div>
                            </div>
                        </DialogHeader>

                        <div className="py-4">
                            <p className="text-sm text-muted-foreground">
                                Tem certeza que deseja excluir a nota fiscal{' '}
                                <span className="font-semibold text-foreground">
                                    {invoiceToDelete?.number}
                                </span>
                                ?
                            </p>
                            {invoiceToDelete && (
                                <div className="mt-4 rounded-lg bg-muted/50 p-3 space-y-1">
                                    <p className="text-xs text-muted-foreground">
                                        Cliente: <span className="font-medium text-foreground">{invoiceToDelete.client}</span>
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Valor: <span className="font-medium text-foreground">{formatCurrency(invoiceToDelete.value)}</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button
                                variant="outline"
                                onClick={handleDeleteCancel}
                                disabled={deleting}
                            >
                                Cancelar
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={handleDeleteConfirm}
                                disabled={deleting}
                                className="gap-2"
                            >
                                {deleting ? (
                                    <>
                                        <span className="animate-spin">⏳</span>
                                        Excluindo...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="h-4 w-4" />
                                        Excluir
                                    </>
                                )}
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            </main>
        </div>
    );
}
