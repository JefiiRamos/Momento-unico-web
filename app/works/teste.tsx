'use client';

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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useEffect, useState } from 'react';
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
// VIEW
// ----------------------------------------------------
function WorkView({ work }: { work: Work }) {
    return (
        <div className="space-y-4 p-2">
            <p>
                <b>Cliente:</b> {work.client}
            </p>
            <p>
                <b>Prazo:</b> {work.date}
            </p>
            <p>
                <b>Status:</b> {work.status}
            </p>
            <p>
                <b>Freelancer:</b> {work.freelancerResponsible}
            </p>
            <p>
                <b>Urgência:</b> {work.urgency}
            </p>
            <p>
                <b>Dificuldade:</b> {work.difficulty}
            </p>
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

// ----------------------------------------------------
// WORKS
// ----------------------------------------------------
export default function Works() {
    const [works, setWorks] = useState<Work[]>([]);
    const [selectedWork, setSelectedWork] = useState<Work | null>(null);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const statusOptions: WorkStatus[] = [
        'aberta',
        'em andamento',
        'concluída',
        'pendente',
    ];

    const loadWorks = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/works');
            const data = await res.json();

            const normalized = data.map((w: any) => ({
                id: w.id.toString(),
                title: w.title,
                client: w.client,
                date: w.dueDate,
                status: w.status?.toLowerCase() ?? 'aberta',
                urgency: w.urgency,
                difficulty: w.difficulty,
                details: w.details ?? '',
                observation: w.observation ?? '',
                technicalDescription: w.technicalDescription ?? '',
                freelancerResponsible: w.freelancer?.name ?? 'Não atribuído',
            }));

            setWorks(normalized);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadWorks();
    }, []);

    const handleStatusChange = async (id: string, status: WorkStatus) => {
        await fetch(`/api/works/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ status }),
        });

        setWorks((prev) =>
            prev.map((w) => (w.id === id ? { ...w, status } : w))
        );
    };

    return (
        <div className="flex min-h-screen bg-white">
            <Sidebar />

            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <h1 className="text-4xl font-bold text-center">
                    Meus Trabalhos
                </h1>

                <Button
                    className="bg-violet-600 hover:bg-violet-700"
                    onClick={() => setIsAddModalOpen(true)} // ✅ AGORA ABRE
                >
                    Novo Trabalho
                </Button>

                {/* ✅ GRID */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4">
                    {loading ? (
                        <div className="col-span-full flex justify-center py-20">
                            <div className="animate-spin rounded-full h-10 w-10 border-4 border-violet-600 border-t-transparent" />
                        </div>
                    ) : works.length === 0 ? (
                        <p className="col-span-full text-center">
                            Nenhum trabalho cadastrado.
                        </p>
                    ) : (
                        works.map((work) => (
                            <Card key={work.id}>
                                <CardHeader>
                                    <CardTitle>{work.title}</CardTitle>
                                </CardHeader>

                                <CardContent>
                                    <p>
                                        <b>Cliente:</b> {work.client}
                                    </p>
                                    <p>
                                        <b>Prazo:</b> {work.date}
                                    </p>
                                    <p>
                                        <b>Urgência:</b> {work.urgency}
                                    </p>
                                    <p>
                                        <b>Dificuldade:</b> {work.difficulty}
                                    </p>
                                </CardContent>

                                <CardFooter className="flex gap-3">
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            setSelectedWork(work);
                                            setIsViewModalOpen(true);
                                        }}
                                    >
                                        Ver
                                    </Button>

                                    <Select
                                        value={work.status}
                                        onValueChange={(v) =>
                                            handleStatusChange(
                                                work.id,
                                                v as WorkStatus
                                            )
                                        }
                                    >
                                        <SelectTrigger>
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

                {/* ✅ MODAL */}
                {selectedWork && (
                    <Dialog
                        open={isViewModalOpen}
                        onOpenChange={setIsViewModalOpen}
                    >
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{selectedWork.title}</DialogTitle>
                            </DialogHeader>
                            <WorkView work={selectedWork} />
                        </DialogContent>
                    </Dialog>
                )}
            </main>
        </div>
    );
}
