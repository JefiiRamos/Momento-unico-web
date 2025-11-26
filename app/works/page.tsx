"use client";

import { useEffect, useState, useMemo, ChangeEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "../sidebar/page";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Clock, Zap, Target, User, TrendingUp, TrendingDown, Filter } from "lucide-react"; 
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

// ----------------------------------------------------
// INTERFACE DE DADOS (WORK)
// ----------------------------------------------------
type WorkStatus = "aberta" | "em andamento" | "concluída" | "pendente";

interface Work {
    id: string;
    title: string;
    client: string;
    date: string;
    status: WorkStatus; 
    details: string;
    urgency: "Alta" | "Média" | "Baixa";
    difficulty: "Fácil" | "Média" | "Difícil";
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

const statusOptions: WorkStatus[] = ["aberta", "em andamento", "concluída", "pendente"];

/* ----------------------------- VIEW COMPONENT ----------------------------- */
function WorkView({ work }: { work: Work }) {
    return (
        <div className="space-y-4 p-2">
            <h3 className="text-xl font-semibold border-b pb-2 text-gray-700">Informações Gerais</h3>
            <div className="grid grid-cols-2 gap-4">
                <p><b>Cliente:</b> {work.client}</p>
                <p><b>Prazo:</b> {work.date}</p>
                <p><b>Status:</b> <span className="font-semibold text-blue-600">{work.status}</span></p>
                <p><b>Freelancer:</b> <span className="font-semibold text-purple-600">{work.freelancerResponsible || 'Não Atribuído'}</span></p>
                <p><b>Urgência:</b> <span className="font-semibold text-red-600">{work.urgency}</span></p>
                <p><b>Dificuldade:</b> <span className="font-semibold text-yellow-600">{work.difficulty}</span></p>
            </div>

            <h3 className="text-xl font-semibold border-b pt-4 pb-2 text-gray-700">Detalhes do Projeto</h3>
            <p><b>Detalhes:</b> {work.details}</p>
            <p><b>Descrição Técnica:</b> {work.technicalDescription}</p>
            <p><b>Observação:</b> {work.observation}</p>
        </div>
    );
}


/* ----------------------------- FORM COMPONENT ----------------------------- */
function WorkForm({ initial, onSubmit, freelancers }: WorkFormProps) {
    const [form, setForm] = useState<Work>(
        initial ?? {
            id: "new",
            title: "",
            client: "",
            date: "",
            // Status inicial ajustado
            status: "aberta",
            details: "",
            urgency: "Média",
            difficulty: "Média",
            freelancerResponsible: "",
            technicalDescription: "",
            observation: "",
        }
    );

    const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setForm(prev => ({ ...prev, [e.target.id]: e.target.value } as Work));
    };

    const handleSelectChange = (field: keyof Work) => (value: string) => {
        // Garantindo que 'status' é tratado corretamente
        if (field === 'status') {
            setForm(prev => ({ ...prev, status: value as WorkStatus } as Work));
        } else {
            setForm(prev => ({ ...prev, [field]: value } as Work));
        }
    };

    return (
        <div className="grid gap-4">
            <Input id="title" placeholder="Título" value={form.title} onChange={handleInputChange} />
            <Input id="client" placeholder="Cliente" value={form.client} onChange={handleInputChange} />
            <Input id="date" placeholder="Prazo (DD/MM/AAAA)" value={form.date} onChange={handleInputChange} />
            
            {/* Selects para Urgência, Dificuldade e Status */}
            <div className="grid grid-cols-3 gap-4">
                <Select value={form.urgency} onValueChange={handleSelectChange('urgency')}>
                    <SelectTrigger>
                        <SelectValue placeholder="Urgência" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Alta">Alta</SelectItem>
                        <SelectItem value="Média">Média</SelectItem>
                        <SelectItem value="Baixa">Baixa</SelectItem>
                    </SelectContent>
                </Select>

                <Select value={form.difficulty} onValueChange={handleSelectChange('difficulty')}>
                    <SelectTrigger>
                        <SelectValue placeholder="Dificuldade" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Fácil">Fácil</SelectItem>
                        <SelectItem value="Média">Média</SelectItem>
                        <SelectItem value="Difícil">Difícil</SelectItem>
                    </SelectContent>
                </Select>
                
                <Select value={form.status} onValueChange={handleSelectChange('status')}>
                    <SelectTrigger>
                        <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                        {statusOptions.map(status => <SelectItem key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>

            {/* Select para Freelancer */}
            <Select value={form.freelancerResponsible} onValueChange={handleSelectChange('freelancerResponsible')}>
                <SelectTrigger>
                    <SelectValue placeholder="Freelancer Responsável" />
                </SelectTrigger>
                <SelectContent>
                    {freelancers.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
            </Select>

            <Textarea id="details" placeholder="Detalhes do projeto" value={form.details} onChange={handleInputChange} />
            <Textarea id="technicalDescription" placeholder="Descrição técnica para o freelancer" value={form.technicalDescription} onChange={handleInputChange} />
            <Textarea id="observation" placeholder="Observações internas" value={form.observation} onChange={handleInputChange} />

            <Button onClick={() => onSubmit(form)} className="bg-green-600 hover:bg-green-700">Salvar Alterações</Button>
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

    // Filtros
    const [selectedUrgency, setSelectedUrgency] = useState("Todas");
    const [selectedDifficulty, setSelectedDifficulty] = useState("Todas");
    const [deadlineSort, setDeadlineSort] = useState("newest");

    const freelancers = [
        "Ana Silva",
        "Carlos Souza",
        "Mariana Costa",
        "Pedro Lima",
        "Julia Santos",
    ];

    const loadWorks = async () => {
        const res = await fetch("/api/works");
        const data = await res.json();
        setWorks(data);
    };

    useEffect(() => {
        loadWorks();
    }, []);
    
    // Função unificada de submit (criação e edição)
    const handleSubmit = async (formData: Work) => {
        if (formData.id === "new") {
            // Criação
            await fetch("/api/works", {
                method: "POST",
                body: JSON.stringify({ ...formData, id: Date.now().toString() }),
            });
        } else {
            // Edição
            await fetch(`/api/works/${formData.id}`, {
                method: "PUT",
                body: JSON.stringify(formData),
            });
        }
        await loadWorks();
        setIsEditing(false);
        setIsViewModalOpen(false);
    };

    // NOVA FUNÇÃO: Altera o status do trabalho e envia a atualização para a API
    const handleStatusChange = async (workId: string, newStatus: WorkStatus) => {
        const workToUpdate = works.find(w => w.id === workId);
        if (!workToUpdate) return;

        const updatedWork = { ...workToUpdate, status: newStatus };

        // Simula o salvamento no banco de dados
        await fetch(`/api/works/${workId}`, {
            method: "PUT",
            body: JSON.stringify(updatedWork),
        });

        // Atualiza a lista localmente
        setWorks(prevWorks => 
            prevWorks.map(w => w.id === workId ? updatedWork : w)
        );
    };

    const handleDelete = async (id: string) => {
        await fetch(`/api/works/${id}`, { method: "DELETE" });
        loadWorks();
    };

    const getUrgencyColor = (urgency: Work['urgency']) => {
        switch (urgency) {
            case 'Alta': return 'text-red-600 font-semibold';
            case 'Média': return 'text-yellow-600 font-semibold';
            case 'Baixa': return 'text-green-600 font-semibold';
            default: return 'text-gray-600';
        }
    };
    
    const getDifficultyColor = (difficulty: Work['difficulty']) => {
        switch (difficulty) {
            case 'Difícil': return 'text-red-600 font-semibold';
            case 'Média': return 'text-yellow-600 font-semibold';
            case 'Fácil': return 'text-green-600 font-semibold';
            default: return 'text-gray-600';
        }
    };

    // Filtros e Ordenação (inalterados)
    const filteredWorks = useMemo(() => {
        const parseDate = (str: string | undefined): number => {
            if (!str || typeof str !== 'string' || !str.includes('/')) {
                return 0;
            }
            const [d, m, y] = str.split("/").map(Number);
            if (isNaN(d) || isNaN(m) || isNaN(y)) {
                return 0;
            }
            return new Date(y, m - 1, d).getTime();
        };

        const filtered = works.filter((work) => {
            const u = selectedUrgency === "Todas" || work.urgency === selectedUrgency;
            const d = selectedDifficulty === "Todas" || work.difficulty === selectedDifficulty;
            return u && d;
        });

        return filtered.sort((a, b) =>
            deadlineSort === "newest"
                ? parseDate(b.date) - parseDate(a.date)
                : parseDate(a.date) - parseDate(b.date)
        );
    }, [works, selectedUrgency, selectedDifficulty, deadlineSort]);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const handleCreateWork = async (data: any) => {
        await fetch("/api/works", {
            method: "POST",
            body: JSON.stringify(data),
        });

        loadWorks(); // recarrega lista
    };


    return (
        <div className="flex min-h-screen bg-white">
            <Sidebar />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <h1 className="text-4xl font-extrabold text-center mb-6">Meus Trabalhos</h1>

                {/* ----------------------------- BARRA DE FILTROS ----------------------------- */}
                {/* ----------------------------- BARRA DE FILTROS + BOTÃO ----------------------------- */}
                <div className="flex flex-wrap justify-between items-center py-4 gap-4">

                    {/* Filtros */}
                    <div className="flex flex-wrap gap-4 items-center">
                        {/* Urgência */}
                        <div className="flex items-center space-x-2">
                            <span className="text-gray-700">Urgência:</span>
                            <Select onValueChange={setSelectedUrgency} value={selectedUrgency}>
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
                            <Select onValueChange={setSelectedDifficulty} value={selectedDifficulty}>
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Todas">Todas</SelectItem>
                                    <SelectItem value="Fácil">Fácil</SelectItem>
                                    <SelectItem value="Média">Média</SelectItem>
                                    <SelectItem value="Difícil">Difícil</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Botão alinhado à direita */}
                    <Button
                    className="bg-violet-600 hover:bg-violet-700 text-white px-6 py-2 rounded-lg shadow-md"
                    onClick={() => setIsAddModalOpen(true)}
                    >
                        Nova Tarefa
                    </Button>

                    <ModalAddWork
                        open={isAddModalOpen}
                        onClose={() => setIsAddModalOpen(false)}
                        onSave={handleCreateWork}
                    />

                </div>


                {/* BOTÃO ADICIONAR TRABALHO — CENTRALIZADO E NA MESMA PALETA (VIOLETA) */}
                <div className="flex justify-center">
                    
                </div>

                {/* ----------------------------- LISTAGEM EM GRID DE 2 COLUNAS ----------------------------- */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4">
                    {filteredWorks.length === 0 ? (
                        <p className="text-center text-gray-500 py-10 col-span-full">Nenhum trabalho encontrado com os filtros selecionados.</p>
                    ) : (
                        filteredWorks.map((work) => (
                            <Card 
                                key={work.id} 
                                className="w-full shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300"
                            >
                                <CardHeader className="p-4 border-b">
                                    <CardTitle className="text-lg font-semibold text-gray-900">{work.title}</CardTitle>
                                </CardHeader>

                                <CardContent className="p-4 space-y-2 text-sm text-gray-700">
                                    <p><b>Cliente:</b> {work.client}</p>
                                    <p><b>Prazo:</b> {work.date}</p>
                                    <p>
                                        <b>Urgência:</b> 
                                        <span className={`ml-1 ${getUrgencyColor(work.urgency)}`}>
                                            {work.urgency}
                                        </span>
                                    </p>
                                    <p>
                                        <b>Dificuldade:</b> 
                                        <span className={`ml-1 ${getDifficultyColor(work.difficulty)}`}>
                                            {work.difficulty}
                                        </span>
                                    </p>
                                </CardContent>

                                <CardFooter className="p-4 flex flex-col sm:flex-row justify-between gap-2 border-t pt-4">
                                    {/* Botão "Ler mais" */}
                                    <Button 
                                        variant="outline" 
                                        className="w-full sm:w-auto text-gray-700 border-gray-300 hover:bg-gray-50"
                                        onClick={() => { setSelectedWork(work); setIsEditing(false); setIsViewModalOpen(true); }}
                                    >
                                        Ler mais
                                    </Button>
                                    
                                    {/* SELECT DE STATUS (Substituindo "Registro de Andamento") */}
                                    <Select 
                                        value={work.status} 
                                        onValueChange={(newStatus) => handleStatusChange(work.id, newStatus as WorkStatus)}
                                    >
                                        <SelectTrigger className="w-full sm:w-[160px] text-gray-700 border-gray-300">
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statusOptions.map(status => (
                                                <SelectItem key={status} value={status}>
                                                    {status.charAt(0).toUpperCase() + status.slice(1)}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    {/* Botão "Upload e Finalizar" */}
                                    <Button 
                                        className="w-full sm:w-auto bg-violet-600 hover:bg-violet-700 text-white"
                                    >
                                        Upload e Finalizar
                                    </Button>
                                </CardFooter>
                            </Card>
                        )))}
                </div>

                {/* Modal de Leitura/Edição */}
                {selectedWork && (
                    <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{isEditing ? "Editar Tarefa" : selectedWork.title}</DialogTitle>
                            </DialogHeader>

                            {isEditing ? (
                                <WorkForm initial={selectedWork} onSubmit={handleSubmit} freelancers={freelancers} />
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
