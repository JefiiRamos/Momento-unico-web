'use client';

import ModalAddWork from '@/components/modal-add-work';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import Sidebar from '../sidebar/page';

// ----------------------------------------------------
// INTERFACE DE DADOS (WORK)
// ----------------------------------------------------
type WorkStatus = 'aberta' | 'em andamento' | 'concluída' | 'pendente';

interface Work {
    id: string;
    title: string;
    client: string;
    date: string;
    status: WorkStatus;
    details: string;
    urgency: 'Alta' | 'Média' | 'Baixa';
    difficulty: 'Fácil' | 'Média' | 'Difícil';
    freelancerResponsible: string;
    technicalDescription: string;
    observation: string;
}

// ----------------------------------------------------
// INTERFACE DE PROPS DO FORMULÁRIO
// ----------------------------------------------------
interface WorkFormProps {
    initial?: Work;
    onSubmit: (form: Work) => void;
    freelancers: string[];
}

const statusOptions: WorkStatus[] = [
    'aberta',
    'em andamento',
    'concluída',
    'pendente',
];

// Função para normalizar status do banco para o formato do frontend
function normalizeStatusFromDB(status: string | null | undefined): WorkStatus {
    if (!status) return 'aberta';
    
    const normalized = status
        .toLowerCase()
        .normalize('NFD') // remove acentos
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/_/g, ' '); // underscore vira espaço
    
    // Mapeia os valores do banco para os valores do frontend
    if (normalized === 'concluida' || normalized === 'concluída') {
        return 'concluída';
    }
    if (normalized === 'em andamento' || normalized === 'emandamento') {
        return 'em andamento';
    }
    if (normalized === 'pendente') {
        return 'pendente';
    }
    if (normalized === 'aberta' || normalized === 'aberto') {
        return 'aberta';
    }
    
    return 'aberta'; // default
}

/* ----------------------------- VIEW COMPONENT ----------------------------- */
function WorkView({ work }: { work: Work }) {
    return (
        <div className="space-y-4 p-2">
            <h3 className="text-xl font-semibold border-b pb-2 text-gray-700">
                Informações Gerais
            </h3>
            <div className="grid grid-cols-2 gap-4">
                <p>
                    <b>Cliente:</b> {work.client}
                </p>
                <p>
                    <b>Prazo:</b> {work.date}
                </p>
                <p>
                    <b>Status:</b>{' '}
                    <span className="font-semibold text-blue-600">
                        {work.status}
                    </span>
                </p>
                <p>
                    <b>Freelancer:</b>{' '}
                    <span className="font-semibold text-purple-600">
                        {work.freelancerResponsible || 'Não Atribuído'}
                    </span>
                </p>
                <p>
                    <b>Urgência:</b>{' '}
                    <span className="font-semibold text-red-600">
                        {work.urgency}
                    </span>
                </p>
                <p>
                    <b>Dificuldade:</b>{' '}
                    <span className="font-semibold text-yellow-600">
                        {work.difficulty}
                    </span>
                </p>
            </div>

            <h3 className="text-xl font-semibold border-b pt-4 pb-2 text-gray-700">
                Detalhes do Projeto
            </h3>
            <p>
                <b>Detalhes:</b> {work.details}
            </p>
            <p>
                <b>Descrição Técnica:</b> {work.technicalDescription}
            </p>
            <p>
                <b>Observação:</b> {work.observation}
            </p>
        </div>
    );
}

/* ----------------------------- FORM COMPONENT ----------------------------- */
function WorkForm({ initial, onSubmit, freelancers }: WorkFormProps) {
    const [form, setForm] = useState<Work>(
        initial ?? {
            id: 'new',
            title: '',
            client: '',
            date: '',
            // Status inicial ajustado
            status: 'aberta',
            details: '',
            urgency: 'Média',
            difficulty: 'Média',
            freelancerResponsible: '',
            technicalDescription: '',
            observation: '',
        }
    );

    const handleInputChange = (
        e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setForm((prev) => ({ ...prev, [e.target.id]: e.target.value } as Work));
    };

    const handleSelectChange = (field: keyof Work) => (value: string) => {
        // Garantindo que 'status' é tratado corretamente
        if (field === 'status') {
            setForm(
                (prev) => ({ ...prev, status: value as WorkStatus } as Work)
            );
        } else {
            setForm((prev) => ({ ...prev, [field]: value } as Work));
        }
    };

    return (
        <div className="grid gap-4">
            <Input
                id="title"
                placeholder="Título"
                value={form.title}
                onChange={handleInputChange}
            />
            <Input
                id="client"
                placeholder="Cliente"
                value={form.client}
                onChange={handleInputChange}
            />
            <Input
                id="date"
                placeholder="Prazo (DD/MM/AAAA)"
                value={form.date}
                onChange={handleInputChange}
            />

            {/* Selects para Urgência, Dificuldade e Status */}
            <div className="grid grid-cols-3 gap-4">
                <Select
                    value={form.urgency}
                    onValueChange={handleSelectChange('urgency')}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Urgência" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Alta">Alta</SelectItem>
                        <SelectItem value="Média">Média</SelectItem>
                        <SelectItem value="Baixa">Baixa</SelectItem>
                    </SelectContent>
                </Select>

                <Select
                    value={form.difficulty}
                    onValueChange={handleSelectChange('difficulty')}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Dificuldade" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Fácil">Fácil</SelectItem>
                        <SelectItem value="Média">Média</SelectItem>
                        <SelectItem value="Difícil">Difícil</SelectItem>
                    </SelectContent>
                </Select>

                <Select
                    value={form.status}
                    onValueChange={handleSelectChange('status')}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                        {statusOptions.map((status) => (
                            <SelectItem key={status} value={status}>
                                {status.charAt(0).toUpperCase() +
                                    status.slice(1)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Select para Freelancer */}
            <Select
                value={form.freelancerResponsible}
                onValueChange={handleSelectChange('freelancerResponsible')}
            >
                <SelectTrigger>
                    <SelectValue placeholder="Freelancer Responsável" />
                </SelectTrigger>
                <SelectContent>
                    {freelancers.map((f) => (
                        <SelectItem key={f} value={f}>
                            {f}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Textarea
                id="details"
                placeholder="Detalhes do projeto"
                value={form.details}
                onChange={handleInputChange}
            />
            <Textarea
                id="technicalDescription"
                placeholder="Descrição técnica para o freelancer"
                value={form.technicalDescription}
                onChange={handleInputChange}
            />
            <Textarea
                id="observation"
                placeholder="Observações internas"
                value={form.observation}
                onChange={handleInputChange}
            />

            <Button
                onClick={() => onSubmit(form)}
                className="bg-green-600 hover:bg-green-700"
            >
                Salvar Alterações
            </Button>
        </div>
    );
}

// ----------------------------------------------------
// FUNÇÃO PRINCIPAL: WORKS
// ----------------------------------------------------
export default function Works() {
    const [works, setWorks] = useState<Work[]>([]);
    const [selectedWork, setSelectedWork] = useState<Work | null>(null);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);

    // Filtros
    const [selectedUrgency, setSelectedUrgency] = useState('Todas');
    const [selectedDifficulty, setSelectedDifficulty] = useState('Todas');
    const [deadlineSort, setDeadlineSort] = useState('newest');

    const freelancers = [
        'Ana Silva',
        'Carlos Souza',
        'Mariana Costa',
        'Pedro Lima',
        'Julia Santos',
    ];

    const loadWorks = async () => {
        try {
            setLoading(true);

            const res = await fetch('/api/works');

            if (!res.ok) {
                console.error('Erro carregando works');
                return;
            }

            const data = await res.json();

            const normalized = data.map((w: any) => ({
                id: w.id.toString(),
                title: w.title,
                client: w.client,
                date: w.dueDate,
                status: normalizeStatusFromDB(w.status),
                urgency: w.urgency,
                difficulty: w.difficulty,
                details: w.details ?? '',
                observation: w.observation ?? '',
                technicalDescription: w.technicalDescription ?? '',
                freelancerResponsible: w.freelancer?.user.name ?? '',
            }));

            setWorks(normalized);
        } catch (err) {
            console.error('Erro no loadWorks:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadWorks();
    }, []);

    // Função unificada de submit (criação e edição)
    const handleSubmit = async (formData: Work) => {
        if (formData.id === 'new') {
            // Criação
            await fetch('/api/works', {
                method: 'POST',
                body: JSON.stringify({
                    ...formData,
                    id: Date.now().toString(),
                }),
            });
        } else {
            // Edição
            await fetch(`/api/works/${formData.id}`, {
                method: 'PUT',
                body: JSON.stringify(formData),
            });
        }
        await loadWorks();
        setIsEditing(false);
        setIsViewModalOpen(false);
    };

    // NOVA FUNÇÃO: Altera o status do trabalho e envia a atualização para a API
    const handleStatusChange = async (
        workId: string,
        newStatus: WorkStatus
    ) => {
        const workToUpdate = works.find((w) => w.id === workId);
        if (!workToUpdate) return;

        try {
            // Atualiza apenas o status na API
            const res = await fetch(`/api/works/${workId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });

            if (!res.ok) {
                console.error('Erro ao atualizar status');
                return;
            }

            // Recarrega os dados da API para garantir consistência
            await loadWorks();
        } catch (error) {
            console.error('Erro ao atualizar status:', error);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir este trabalho?')) {
            return;
        }

        try {
            const res = await fetch(`/api/works/${id}`, { method: 'DELETE' });
            
            if (!res.ok) {
                const error = await res.json().catch(() => ({ message: 'Erro ao excluir trabalho' }));
                alert(error.message || 'Erro ao excluir trabalho');
                return;
            }

            // Atualiza a lista localmente removendo o item excluído
            setWorks((prevWorks) => prevWorks.filter((w) => w.id !== id));
        } catch (error) {
            console.error('Erro ao excluir trabalho:', error);
            alert('Erro ao excluir trabalho. Tente novamente.');
        }
    };

    const getUrgencyColor = (urgency: Work['urgency']) => {
        switch (urgency) {
            case 'Alta':
                return 'text-red-600 font-semibold';
            case 'Média':
                return 'text-yellow-600 font-semibold';
            case 'Baixa':
                return 'text-green-600 font-semibold';
            default:
                return 'text-gray-600';
        }
    };

    const getDifficultyColor = (difficulty: Work['difficulty']) => {
        switch (difficulty) {
            case 'Difícil':
                return 'text-red-600 font-semibold';
            case 'Média':
                return 'text-yellow-600 font-semibold';
            case 'Fácil':
                return 'text-green-600 font-semibold';
            default:
                return 'text-gray-600';
        }
    };

    // Filtros e Ordenação (inalterados)
    const filteredWorks = useMemo(() => {
        const parseDate = (str: string | undefined): number => {
            if (!str || typeof str !== 'string' || !str.includes('/')) {
                return 0;
            }
            const [d, m, y] = str.split('/').map(Number);
            if (isNaN(d) || isNaN(m) || isNaN(y)) {
                return 0;
            }
            return new Date(y, m - 1, d).getTime();
        };

        const filtered = works.filter((work) => {
            const u =
                selectedUrgency === 'Todas' || work.urgency === selectedUrgency;
            const d =
                selectedDifficulty === 'Todas' ||
                work.difficulty === selectedDifficulty;
            return u && d;
        });

        return filtered.sort((a, b) =>
            deadlineSort === 'newest'
                ? parseDate(b.date) - parseDate(a.date)
                : parseDate(a.date) - parseDate(b.date)
        );
    }, [works, selectedUrgency, selectedDifficulty, deadlineSort]);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const handleCreateWork = async (data: any) => {
        await fetch('/api/works', {
            method: 'POST',
            body: JSON.stringify(data),
        });

        loadWorks(); // recarrega lista
    };

    return (
        <div className="flex min-h-screen bg-white">
            <Sidebar />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <h1 className="text-4xl font-extrabold text-center mb-6">
                    Meus Trabalhos
                </h1>

                {/* ----------------------------- BARRA DE FILTROS ----------------------------- */}
                {/* ----------------------------- BARRA DE FILTROS + BOTÃO ----------------------------- */}
                <div className="flex flex-wrap justify-between items-center py-4 gap-4">
                    {/* Filtros */}
                    <div className="flex flex-wrap gap-4 items-center">
                        {/* Urgência */}
                        <div className="flex items-center space-x-2">
                            <span className="text-gray-700">Urgência:</span>
                            <Select
                                onValueChange={setSelectedUrgency}
                                value={selectedUrgency}
                            >
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Todas">Todas</SelectItem>
                                    <SelectItem value="Alta">Alta</SelectItem>
                                    <SelectItem value="Média">Média</SelectItem>
                                    <SelectItem value="Baixa">Baixa</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Dificuldade */}
                        <div className="flex items-center space-x-2">
                            <span className="text-gray-700">Dificuldade:</span>
                            <Select
                                onValueChange={setSelectedDifficulty}
                                value={selectedDifficulty}
                            >
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Todas">Todas</SelectItem>
                                    <SelectItem value="Fácil">Fácil</SelectItem>
                                    <SelectItem value="Média">Média</SelectItem>
                                    <SelectItem value="Difícil">
                                        Difícil
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Botão alinhado à direita */}
                    <Button
                        className="bg-violet-600 hover:bg-violet-700 text-white px-6 py-2 rounded-lg shadow-md"
                        onClick={() => setIsAddModalOpen(true)}
                    >
                        Novo Trabalho
                    </Button>

                    <ModalAddWork
                        open={isAddModalOpen}
                        onClose={() => setIsAddModalOpen(false)}
                        onSave={handleCreateWork}
                    />
                </div>

                {/* BOTÃO ADICIONAR TRABALHO — CENTRALIZADO E NA MESMA PALETA (VIOLETA) */}
                <div className="flex justify-center"></div>

                {/* ----------------------------- LISTAGEM EM GRID DE 2 COLUNAS ----------------------------- */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4">
                    {loading ? (
                        <div className="col-span-full flex justify-center py-20">
                            <div className="animate-spin rounded-full h-10 w-10 border-4 border-violet-600 border-t-transparent" />
                        </div>
                    ) : works.length === 0 ? (
                        <p className="col-span-full text-center">
                            Nenhum trabalho cadastrado.
                        </p>
                    ) : filteredWorks.length === 0 ? (
                        <p className="col-span-full text-center">
                            Nenhum trabalho encontrado com os filtros selecionados.
                        </p>
                    ) : (
                        filteredWorks.map((work) => (
                            <Card
                                key={work.id}
                                className="rounded-2xl border shadow-sm hover:shadow-lg transition-all bg-white"
                            >
                                {/* HEADER */}
                                <CardHeader className="flex flex-row items-start justify-between pb-2">
                                    <div className="space-y-1">
                                        <CardTitle className="text-lg font-bold text-gray-900">
                                            {work.title}
                                        </CardTitle>

                                        <span className="text-sm text-gray-500">
                                            Cliente: {work.client}
                                        </span>
                                    </div>

                                    {/* STATUS BADGE */}
                                    <span
                                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                            work.status === 'concluída'
                                                ? 'bg-green-100 text-green-700'
                                                : work.status === 'em andamento'
                                                ? 'bg-blue-100 text-blue-700'
                                                : work.status === 'pendente'
                                                ? 'bg-yellow-100 text-yellow-700'
                                                : 'bg-gray-100 text-gray-700'
                                        }`}
                                    >
                                        {work.status}
                                    </span>
                                </CardHeader>

                                {/* CONTENT */}
                                <CardContent className="space-y-3 text-sm text-gray-700">
                                    <div className="flex justify-between">
                                        <span>
                                            <b>Prazo:</b> {work.date}
                                        </span>
                                        <span>
                                            <b>Freelancer:</b>{' '}
                                            {work.freelancerResponsible ||
                                                'Não atribuído'}
                                        </span>
                                    </div>

                                    <div className="flex justify-between">
                                        <span
                                            className={getUrgencyColor(
                                                work.urgency
                                            )}
                                        >
                                            <b>Urgência:</b> {work.urgency}
                                        </span>

                                        <span
                                            className={getDifficultyColor(
                                                work.difficulty
                                            )}
                                        >
                                            <b>Dificuldade:</b>{' '}
                                            {work.difficulty}
                                        </span>
                                    </div>
                                </CardContent>

                                {/* FOOTER */}
                                <CardFooter className="flex items-center justify-between pt-4">
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            className="rounded-xl"
                                            onClick={() => {
                                                setSelectedWork(work);
                                                setIsViewModalOpen(true);
                                            }}
                                        >
                                            Ver
                                        </Button>

                                        <Button
                                            variant="outline"
                                            className="rounded-xl text-red-600 border-red-200 hover:bg-red-50"
                                            onClick={() =>
                                                handleDelete(work.id)
                                            }
                                        >
                                            Excluir
                                        </Button>
                                    </div>

                                    <Select
                                        value={work.status}
                                        onValueChange={(v) =>
                                            handleStatusChange(
                                                work.id,
                                                v as WorkStatus
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-[150px] rounded-xl">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statusOptions.map((status) => (
                                                <SelectItem
                                                    key={status}
                                                    value={status}
                                                >
                                                    {status}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </CardFooter>
                            </Card>
                        ))
                    )}
                </div>

                {/* Modal de Leitura/Edição */}
                {selectedWork && (
                    <Dialog
                        open={isViewModalOpen}
                        onOpenChange={setIsViewModalOpen}
                    >
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>
                                    {isEditing
                                        ? 'Editar Tarefa'
                                        : selectedWork.title}
                                </DialogTitle>
                            </DialogHeader>

                            {isEditing ? (
                                <WorkForm
                                    initial={selectedWork}
                                    onSubmit={handleSubmit}
                                    freelancers={freelancers}
                                />
                            ) : (
                                <WorkView work={selectedWork} />
                            )}
                        </DialogContent>
                    </Dialog>
                )}
            </main>
        </div>
    );
}
