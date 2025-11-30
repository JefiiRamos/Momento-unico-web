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
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type ChangeEvent,
    type DragEvent,
} from 'react';
import Sidebarfreela from '../sidebarfreela/page';

/* ============================
   TIPAGEM
============================ */
type JobImage = {
    id: number;
    url: string;
    filename: string;
};

type Job = {
    id: number;
    title: string;
    client: string;
    date: string;
    status: string;
    details: string;
    urgency: string;
    difficulty: string;
    technicalDescription: string;
    observation?: string;
    images?: JobImage[];
};

/* ============================
   HELPERS
============================ */
function formatDate(raw: string | null | undefined): string {
    if (!raw) return '-';
    if (raw.includes('-')) {
        const d = new Date(raw);
        if (!isNaN(d.getTime())) return d.toLocaleDateString('pt-BR');
    }
    return raw;
}

function getStatusInfo(status: string) {
    const s = status?.toUpperCase?.() ?? '';

    switch (s) {
        case 'CONCLUIDA':
        case 'CONCLUÍDA':
            return {
                label: 'Concluído',
                className:
                    'bg-emerald-100 text-emerald-700 border border-emerald-200',
            };
        case 'EM_ANDAMENTO':
            return {
                label: 'Em andamento',
                className:
                    'bg-amber-100 text-amber-700 border border-amber-200',
            };
        case 'PENDENTE':
            return {
                label: 'Pendente',
                className: 'bg-rose-100 text-rose-700 border border-rose-200',
            };
        default:
            return {
                label: 'Aberta',
                className: 'bg-sky-100 text-sky-700 border border-sky-200',
            };
    }
}

/* ============================
   COMPONENTE DE UPLOAD
============================ */
function UploadDialog({ job }: { job: Job }) {
    const [files, setFiles] = useState<File[]>([]);
    const [observation, setObservation] = useState('');
    const [open, setOpen] = useState(false);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    function handleAreaClick() {
        fileInputRef.current?.click();
    }

    function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
        const list = e.target.files ? Array.from(e.target.files) : [];
        setFiles(list);
    }

    function handleDrop(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        const list = e.dataTransfer.files
            ? Array.from(e.dataTransfer.files)
            : [];
        setFiles(list);
    }

    function handleDragOver(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
    }

    async function handleUpload() {
        if (!files.length) return;

        try {
            setUploading(true);

            const formData = new FormData();
            files.forEach((file) => formData.append('files', file));
            if (observation.trim()) {
                formData.append('observation', observation.trim());
            }

            const res = await fetch(`/api/works/${job.id}/upload`, {
                method: 'POST',
                body: formData,
            });

            if (!res.ok) {
                console.error('Erro no upload');
                return;
            }

            setFiles([]);
            setObservation('');
            setOpen(false);
        } catch (err) {
            console.error('UPLOAD FRONT ERROR:', err);
        } finally {
            setUploading(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="flex-1" disabled={uploading}>
                    {uploading ? 'Enviando...' : 'Upload e finalizar'}
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>Upload de fotos para {job.title}</DialogTitle>
                    <DialogDescription>
                        Arraste e solte suas fotos aqui ou clique para
                        selecionar os arquivos.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div
                        className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/30 transition-colors text-center px-4"
                        onClick={handleAreaClick}
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                    >
                        <p className="text-muted-foreground text-sm mb-1">
                            Arraste e solte ou clique para selecionar
                        </p>
                        {!!files.length && (
                            <p className="text-xs text-foreground">
                                {files.length} arquivo(s) selecionado(s)
                            </p>
                        )}
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={handleFileChange}
                    />

                    <div className="grid w-full gap-1.5">
                        <Label>Observações (opcional)</Label>
                        <Textarea
                            placeholder="Deixe uma observação para o cliente..."
                            value={observation}
                            onChange={(e) => setObservation(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex justify-end">
                    <Button
                        onClick={handleUpload}
                        disabled={uploading || !files.length}
                    >
                        {uploading ? 'Finalizando...' : 'Finalizar upload'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

/* ============================
   MODAL DE DETALHES + IMAGENS
============================ */
function JobDetailsDialog({ job }: { job: Job }) {
    const [open, setOpen] = useState(false);
    const [images, setImages] = useState<JobImage[]>([]);
    const [loading, setLoading] = useState(false);

    async function loadImages() {
        try {
            setLoading(true);
            const res = await fetch(`/api/works/${job.id}/images`);
            if (!res.ok) {
                throw new Error('Resposta não OK da API');
            }
            const data = await res.json();
            if (Array.isArray(data)) setImages(data);
        } catch (error) {
            console.error('Erro ao carregar imagens:', error);
        } finally {
            setLoading(false);
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                setOpen(v);
                if (v) loadImages();
            }}
        >
            <DialogTrigger asChild>
                <Button variant="outline" className="flex-1">
                    Ver mais
                </Button>
            </DialogTrigger>

            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{job.title}</DialogTitle>
                    <DialogDescription>
                        Informações completas do trabalho
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-3 text-sm">
                    <p>
                        <b>Cliente:</b> {job.client}
                    </p>
                    <p>
                        <b>Prazo:</b> {job.date}
                    </p>
                    <p>
                        <b>Urgência:</b> {job.urgency}
                    </p>
                    <p>
                        <b>Dificuldade:</b> {job.difficulty}
                    </p>

                    {!!job.details && (
                        <p>
                            <b>Detalhes:</b> {job.details}
                        </p>
                    )}

                    {!!job.technicalDescription && (
                        <p>
                            <b>Descrição técnica:</b> {job.technicalDescription}
                        </p>
                    )}

                    {!!job.observation && (
                        <p>
                            <b>Observações:</b> {job.observation}
                        </p>
                    )}
                </div>

                <div className="pt-4">
                    <h3 className="font-semibold mb-2">Imagens</h3>

                    {loading ? (
                        <div className="py-8 text-center text-sm text-muted-foreground">
                            Carregando imagens...
                        </div>
                    ) : images.length === 0 ? (
                        <div className="py-6 text-center text-sm text-muted-foreground">
                            Nenhuma imagem enviada ainda.
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {images.map((img) => (
                                <a
                                    key={img.id}
                                    href={img.url}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <img
                                        src={img.url}
                                        alt={img.filename}
                                        className="rounded-lg border object-cover w-full h-36 hover:opacity-90 transition"
                                    />
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

/* ============================
   PÁGINA PRINCIPAL
============================ */
export default function WorksFreelaPage() {
    const [selectedUrgency, setSelectedUrgency] = useState('Todas');
    const [selectedDifficulty, setSelectedDifficulty] = useState('Todas');
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const res = await fetch('/api/works/freela');
                const data = await res.json();

                const normalized: Job[] = data.map((w: any) => ({
                    id: w.id,
                    title: w.title,
                    client:
                        w.client || w.user?.name || 'Cliente não identificado',
                    date: formatDate(w.dueDate),
                    status: w.status || 'ABERTA',
                    details: w.details || '',
                    urgency: w.urgency || 'Média',
                    difficulty: w.difficulty || 'Média',
                    technicalDescription: w.technicalDescription || '',
                    observation: w.observation || undefined,
                }));

                setJobs(normalized);
            } catch (error) {
                console.error('Erro ao carregar trabalhos:', error);
            } finally {
                setLoading(false);
            }
        };

        load();
    }, []);

    const filteredJobs = useMemo(() => {
        return jobs.filter((job) => {
            const u =
                selectedUrgency === 'Todas' || job.urgency === selectedUrgency;
            const d =
                selectedDifficulty === 'Todas' ||
                job.difficulty === selectedDifficulty;
            return u && d;
        });
    }, [jobs, selectedUrgency, selectedDifficulty]);

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarfreela />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <h1 className="text-3xl font-bold text-center">
                    Meus Trabalhos
                </h1>

                {loading ? (
                    <div className="flex justify-center py-24">
                        <div className="h-10 w-10 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" />
                    </div>
                ) : filteredJobs.length === 0 ? (
                    <div className="flex justify-center py-24">
                        <Card className="max-w-md w-full text-center shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-xl">
                                    Nenhum trabalho encontrado
                                </CardTitle>
                                <p className="text-sm text-muted-foreground">
                                    Você ainda não possui trabalhos atribuídos
                                    ou os filtros selecionados não retornaram
                                    resultados.
                                </p>
                            </CardHeader>
                            <CardFooter className="flex flex-col gap-2 items-center">
                                <span className="text-xs text-muted-foreground">
                                    Tente ajustar os filtros ou aguarde novos
                                    trabalhos serem enviados para você.
                                </span>
                            </CardFooter>
                        </Card>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {filteredJobs.map((job) => {
                            const statusInfo = getStatusInfo(job.status);

                            return (
                                <Card key={job.id}>
                                    <CardHeader className="flex justify-between flex-row">
                                        <CardTitle>{job.title}</CardTitle>
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs ${statusInfo.className}`}
                                        >
                                            {statusInfo.label}
                                        </span>
                                    </CardHeader>

                                    <CardContent className="space-y-2 text-sm">
                                        <p>
                                            <b>Cliente:</b> {job.client}
                                        </p>
                                        <p>
                                            <b>Prazo:</b> {job.date}
                                        </p>
                                        <p>
                                            <b>Urgência:</b> {job.urgency}
                                        </p>
                                        <p>
                                            <b>Dificuldade:</b> {job.difficulty}
                                        </p>
                                    </CardContent>

                                    <CardFooter className="flex gap-2">
                                        <JobDetailsDialog job={job} />
                                        <UploadDialog job={job} />
                                    </CardFooter>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
