import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AddressInput } from '@/components/address-input';
import { useEffect, useState } from 'react';

interface Freelancer {
    id: number;
    user: {
        name: string;
        email: string;
        id: number;
    };
}

interface ModalAddWorkProps {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
}

interface Client {
    id: number;
    name: string;
    email: string;
}

export default function ModalAddWork({
    open,
    onClose,
    onSave,
}: ModalAddWorkProps) {
    const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(false);
    
    const initialForm = {
        title: '',
        client: '',
        clientId: null,
        date: '',
        urgency: 'Média',
        difficulty: 'Média',
        details: '',
        technicalDescription: '',
        observation: '',
        location: '',
        freelancerId: null,
    };

    const [form, setForm] = useState<any>(initialForm);

    // Load freelancers and clients from API
    useEffect(() => {
        if (!open) return;
        
        setLoading(true);
        Promise.all([
            fetch('/api/freelancers').then((res) => res.json()),
            fetch('/api/clients').then((res) => res.json())
        ])
            .then(([freelancersData, clientsData]) => {
                setFreelancers(freelancersData);
                setClients(clientsData);
                setLoading(false);
            })
            .catch((error) => {
                console.error('Erro ao carregar dados:', error);
                setLoading(false);
            });
    }, [open]);

    // Reset form when modal closes
    useEffect(() => {
        if (!open) {
            setForm(initialForm);
        }
    }, [open]);

    function handleChange(key: string, value: string) {
        setForm((prev: any) => {
            // Se for freelancerId e o valor for "0" (Nenhum), converter para null
            if (key === 'freelancerId') {
                return { ...prev, [key]: value === '0' ? null : Number(value) };
            }
            // Se for clientId e o valor for "0" (Nenhum), converter para null
            if (key === 'clientId') {
                const clientId = value === '0' ? null : Number(value);
                const selectedClient = clients.find((c) => c.id === clientId);
                return { 
                    ...prev, 
                    [key]: clientId,
                    client: selectedClient?.name || ''
                };
            }
            return { ...prev, [key]: value };
        });
    }

    function handleSubmit() {
        // Validação básica
        if (!form.title || !form.title.trim()) {
            alert('Por favor, preencha o título do trabalho.');
            return;
        }
        
        if (!form.location || !form.location.trim()) {
            alert('Por favor, preencha a localização do trabalho.');
            return;
        }

        // Formatar data se necessário
        let formattedDate = form.date;
        if (formattedDate && formattedDate.includes('/')) {
            // Se a data está no formato DD/MM/AAAA, manter como está
            // Se estiver no formato AAAA-MM-DD (do input type="date"), converter
            if (formattedDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
                const [year, month, day] = formattedDate.split('-');
                formattedDate = `${day}/${month}/${year}`;
            }
        }

        const dataToSave = {
            ...form,
            date: formattedDate || '',
            dueDate: formattedDate || '',
            // Garantir que freelancerId seja null se for "0" ou string vazia
            freelancerId: form.freelancerId === '0' || form.freelancerId === '' || form.freelancerId === null 
                ? null 
                : (typeof form.freelancerId === 'string' ? Number(form.freelancerId) : form.freelancerId),
            // Garantir que userId (clientId) seja null se for "0" ou string vazia
            userId: form.clientId === '0' || form.clientId === '' || form.clientId === null 
                ? null 
                : (typeof form.clientId === 'string' ? Number(form.clientId) : form.clientId),
        };

        onSave(dataToSave);
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-0">
                <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0">
                    <DialogTitle>Adicionar Novo Trabalho</DialogTitle>
                </DialogHeader>

                <div className="px-6 pb-6 overflow-y-auto flex-1 space-y-5">
                    {/* Título */}
                    <div className="space-y-2">
                        <Label htmlFor="title" className="text-sm font-medium">
                            Título <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="title"
                            placeholder="Digite o título do trabalho"
                            value={form.title}
                            onChange={(e) => handleChange('title', e.target.value)}
                            required
                        />
                    </div>

                    {/* Cliente */}
                    <div className="space-y-2">
                        <Label htmlFor="client" className="text-sm font-medium">
                            Cliente
                        </Label>
                        <Select
                            value={form.clientId === null || form.clientId === '' ? '0' : form.clientId.toString()}
                            onValueChange={(v) => handleChange('clientId', v)}
                        >
                            <SelectTrigger id="client">
                                <SelectValue placeholder="Selecione o cliente (opcional)" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="0">Nenhum</SelectItem>
                                {loading ? (
                                    <SelectItem value="loading" disabled>Carregando...</SelectItem>
                                ) : (
                                    clients.map((c) => (
                                        <SelectItem key={c.id} value={c.id.toString()}>
                                            {c.name} ({c.email})
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Data */}
                    <div className="space-y-2">
                        <Label htmlFor="date" className="text-sm font-medium">
                            Prazo de Entrega
                        </Label>
                        <Input
                            id="date"
                            type="date"
                            value={form.date}
                            onChange={(e) => handleChange('date', e.target.value)}
                        />
                    </div>

                    {/* Localização */}
                    <div className="space-y-2">
                        <Label htmlFor="location" className="text-sm font-medium">
                            Localização <span className="text-red-500">*</span>
                        </Label>
                        <AddressInput
                            id="location"
                            value={form.location || ''}
                            onChange={(value) => handleChange('location', value)}
                            placeholder="Endereço completo onde ocorrerá o trabalho"
                            required
                        />
                    </div>

                    {/* Urgência e Dificuldade em Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="urgency" className="text-sm font-medium">
                                Urgência
                            </Label>
                            <Select
                                value={form.urgency}
                                onValueChange={(v) => handleChange('urgency', v)}
                            >
                                <SelectTrigger id="urgency">
                                    <SelectValue placeholder="Selecione a urgência" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Baixa">Baixa</SelectItem>
                                    <SelectItem value="Média">Média</SelectItem>
                                    <SelectItem value="Alta">Alta</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="difficulty" className="text-sm font-medium">
                                Dificuldade
                            </Label>
                            <Select
                                value={form.difficulty}
                                onValueChange={(v) => handleChange('difficulty', v)}
                            >
                                <SelectTrigger id="difficulty">
                                    <SelectValue placeholder="Selecione a dificuldade" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Fácil">Fácil</SelectItem>
                                    <SelectItem value="Média">Média</SelectItem>
                                    <SelectItem value="Difícil">Difícil</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Freelancer */}
                    <div className="space-y-2">
                        <Label htmlFor="freelancer" className="text-sm font-medium">
                            Freelancer Responsável
                        </Label>
                        <Select
                            value={form.freelancerId === null || form.freelancerId === '' ? '0' : form.freelancerId.toString()}
                            onValueChange={(v) => handleChange('freelancerId', v)}
                        >
                            <SelectTrigger id="freelancer">
                                <SelectValue placeholder="Selecione o freelancer (opcional)" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="0">Nenhum</SelectItem>
                                {loading ? (
                                    <SelectItem value="loading" disabled>Carregando...</SelectItem>
                                ) : (
                                    freelancers.map((f) => (
                                        <SelectItem key={f.id} value={f.id.toString()}>
                                            {f.user?.name || 'Sem nome'} {f.user?.email && `(${f.user.email})`}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Descrição */}
                    <div className="space-y-2">
                        <Label htmlFor="details" className="text-sm font-medium">
                            Descrição do Projeto
                        </Label>
                        <Textarea
                            id="details"
                            placeholder="Descreva os detalhes do projeto..."
                            value={form.details}
                            onChange={(e) => handleChange('details', e.target.value)}
                            rows={4}
                        />
                    </div>

                    {/* Descrição Técnica */}
                    <div className="space-y-2">
                        <Label htmlFor="technicalDescription" className="text-sm font-medium">
                            Descrição Técnica
                        </Label>
                        <Textarea
                            id="technicalDescription"
                            placeholder="Informações técnicas para o freelancer..."
                            value={form.technicalDescription}
                            onChange={(e) =>
                                handleChange('technicalDescription', e.target.value)
                            }
                            rows={4}
                        />
                    </div>

                    {/* Observações */}
                    <div className="space-y-2">
                        <Label htmlFor="observation" className="text-sm font-medium">
                            Observações Internas
                        </Label>
                        <Textarea
                            id="observation"
                            placeholder="Observações adicionais (não visíveis para o freelancer)..."
                            value={form.observation}
                            onChange={(e) =>
                                handleChange('observation', e.target.value)
                            }
                            rows={3}
                        />
                    </div>
                </div>

                <div className="px-6 pb-6 pt-4 flex gap-2 flex-shrink-0 border-t">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        className="flex-1"
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        className="flex-1 bg-violet-600 text-white hover:bg-violet-700"
                        disabled={loading}
                    >
                        {loading ? 'Salvando...' : 'Salvar'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
