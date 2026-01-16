'use client';

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Download, Globe, Star } from 'lucide-react';
import Sidebarclient from '../sidebarclient/page';

type WorkStatus = 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDA' | 'PENDENTE' | string;

interface Work {
    id: number;
    title: string;
    client: string;
    dueDate: string; // string no banco
    status: WorkStatus;
    details?: string | null;
    observation?: string | null;
    technicalDescription?: string | null;
    description?: string | null;
    freelancer?: {
        user: {
            name: string;
            email: string;
        };
    } | null;
}

function ScheduledServicesContent() {
    const { data: session } = useSession();
    const [works, setWorks] = useState<Work[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const userId = (session?.user as any)?.id;

        console.log(session?.user);

        if (!userId) {
            // se você ainda não injeta o id na session, depois ajusta aqui
            return;
        }

        async function loadWorks() {
            try {
                setLoading(true);
                setError(null);

                const res = await fetch(`/api/works?userId=${userId}`);
                if (!res.ok) {
                    throw new Error('Erro ao buscar serviços agendados');
                }

                const data: Work[] = await res.json();
                console.log(data);
                setWorks(data);
            } catch (err: any) {
                console.error('Erro ao carregar works:', err);
                setError('Não foi possível carregar seus serviços agendados.');
            } finally {
                setLoading(false);
            }
        }

        loadWorks();
    }, [session]);

    const getStatusLabel = (status: WorkStatus) => {
        switch (status) {
            case 'ABERTA':
                return 'Aguardando Aprovação';
            case 'EM_ANDAMENTO':
                return 'Em Andamento';
            case 'CONCLUIDA':
                return 'Concluído';
            case 'PENDENTE':
                return 'Pendente';
            default:
                return status;
        }
    };

    const getStatusColor = (status: WorkStatus) => {
        switch (status) {
            case 'ABERTA':
            case 'PENDENTE':
                return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
            case 'EM_ANDAMENTO':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
            case 'CONCLUIDA':
                return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
        }
    };

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarclient />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <h1 className="text-3xl font-bold text-foreground text-center">
                    Meus Serviços Agendados
                </h1>

                {error && (
                    <p className="text-sm text-red-500 text-center">{error}</p>
                )}

                {loading ? (
                    <p className="text-center text-muted-foreground">
                        Carregando serviços agendados...
                    </p>
                ) : works.length === 0 ? (
                    <p className="text-center text-muted-foreground">
                        Você ainda não possui serviços agendados.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {works.map((service) => {
                            const photographerName =
                                service.freelancer?.user.name ||
                                'Fotógrafo não definido';

                            const photographerEmail =
                                service.freelancer?.user.email || '';

                            return (
                                <Dialog key={service.id}>
                                    <Card className="flex flex-col">
                                        <CardHeader>
                                            <CardTitle className="text-lg">
                                                {service.title}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="flex-grow space-y-3">
                                            <p className="text-sm text-muted-foreground">
                                                <span className="font-semibold text-foreground">
                                                    Fotógrafo:
                                                </span>{' '}
                                                {photographerName}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                <span className="font-semibold text-foreground">
                                                    Data do Serviço:
                                                </span>{' '}
                                                {service.dueDate}
                                            </p>
                                            <div className="flex items-center gap-2 pt-2">
                                                <span className="font-semibold text-foreground text-sm">
                                                    Status:
                                                </span>
                                                <span
                                                    className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                                                        service.status
                                                    )}`}
                                                >
                                                    {getStatusLabel(
                                                        service.status
                                                    )}
                                                </span>
                                            </div>
                                        </CardContent>
                                        <div className="p-6 pt-0 space-y-2">
                                            <DialogTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    className="w-full"
                                                >
                                                    Ver Detalhes
                                                </Button>
                                            </DialogTrigger>

                                            {service.status === 'CONCLUIDA' && (
                                                <>
                                                    <Button className="w-full">
                                                        <Download className="mr-2 h-4 w-4" />
                                                        Download das Fotos
                                                    </Button>
                                                    <Button
                                                        variant="secondary"
                                                        className="w-full"
                                                    >
                                                        <Star className="mr-2 h-4 w-4" />
                                                        Avaliar Serviço
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </Card>

                                    <DialogContent className="sm:max-w-[625px]">
                                        <DialogHeader>
                                            <DialogTitle className="text-2xl">
                                                {service.title}
                                            </DialogTitle>
                                            <DialogDescription>
                                                Detalhes completos do serviço
                                                agendado e informações do
                                                fotógrafo.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="grid gap-6 py-4">
                                            <div className="space-y-2">
                                                <h4 className="font-semibold text-lg">
                                                    Detalhes do Serviço
                                                </h4>
                                                <p className="text-sm text-muted-foreground">
                                                    <span className="font-medium text-foreground">
                                                        Data:
                                                    </span>{' '}
                                                    {service.dueDate}
                                                </p>
                                                {service.description && (
                                                    <p className="text-sm text-muted-foreground">
                                                        <span className="font-medium text-foreground">
                                                            Descrição:
                                                        </span>{' '}
                                                        {service.description}
                                                    </p>
                                                )}
                                                {service.technicalDescription && (
                                                    <p className="text-sm text-muted-foreground">
                                                        <span className="font-medium text-foreground">
                                                            Descrição técnica:
                                                        </span>{' '}
                                                        {
                                                            service.technicalDescription
                                                        }
                                                    </p>
                                                )}
                                                {service.details && (
                                                    <p className="text-sm text-muted-foreground">
                                                        <span className="font-medium text-foreground">
                                                            Detalhes:
                                                        </span>{' '}
                                                        {service.details}
                                                    </p>
                                                )}
                                                {service.observation && (
                                                    <p className="text-sm text-muted-foreground">
                                                        <span className="font-medium text-foreground">
                                                            Observações:
                                                        </span>{' '}
                                                        {service.observation}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="space-y-3">
                                                <h4 className="font-semibold text-lg">
                                                    Informações do Fotógrafo
                                                </h4>
                                                <p className="text-sm font-semibold text-foreground">
                                                    {photographerName}
                                                </p>
                                                {photographerEmail && (
                                                    <p className="text-sm text-muted-foreground">
                                                        {photographerEmail}
                                                    </p>
                                                )}
                                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                                    {/* Se no futuro você guardar portfólio na tabela, é só trocar aqui */}
                                                    <a
                                                        href="#"
                                                        className="flex items-center gap-2 cursor-not-allowed opacity-60"
                                                        onClick={(e) =>
                                                            e.preventDefault()
                                                        }
                                                    >
                                                        <Globe className="h-4 w-4" />
                                                        <span>
                                                            Portfólio (em breve)
                                                        </span>
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <DialogClose asChild>
                                                <Button
                                                    type="button"
                                                    variant="secondary"
                                                >
                                                    Fechar
                                                </Button>
                                            </DialogClose>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}

export default function ScheduledServicesPage() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Não renderiza até estar montado no cliente
    if (!mounted) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    return <ScheduledServicesContent />;
}
