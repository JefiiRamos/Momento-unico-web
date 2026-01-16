'use client';

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import Sidebarclient from '../sidebarclient/page';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Download, Image as ImageIcon, Search, FileText, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

type WorkFile = {
    id: number;
    workId: number;
    workTitle: string;
    url: string;
    filename: string;
    createdAt: string;
    workStatus: string;
};

function ArquivosFinaisContent() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [files, setFiles] = useState<WorkFile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            router.push('/sigin');
            return;
        }

        loadFiles();
    }, [status, session, router]);

    const loadFiles = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/works?userId=' + session?.user?.id);
            
            if (response.ok) {
                const works = await response.json();
                const allFiles: WorkFile[] = [];
                
                works.forEach((work: any) => {
                    if (work.images && work.images.length > 0) {
                        work.images.forEach((image: any) => {
                            allFiles.push({
                                id: image.id,
                                workId: work.id,
                                workTitle: work.title,
                                url: image.url,
                                filename: image.filename,
                                createdAt: image.createdAt,
                                workStatus: work.status,
                            });
                        });
                    }
                });
                
                // Ordenar por data (mais recente primeiro)
                allFiles.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                setFiles(allFiles);
            }
        } catch (error) {
            console.error('Erro ao carregar arquivos:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredFiles = files.filter((file) =>
        file.workTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        file.filename.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleDownload = (url: string, filename: string) => {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const groupedByWork = filteredFiles.reduce((acc, file) => {
        if (!acc[file.workId]) {
            acc[file.workId] = {
                workTitle: file.workTitle,
                workStatus: file.workStatus,
                files: [],
            };
        }
        acc[file.workId].files.push(file);
        return acc;
    }, {} as Record<number, { workTitle: string; workStatus: string; files: WorkFile[] }>);

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarclient />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Arquivos Finais</h1>
                    <p className="text-muted-foreground">
                        Baixe e visualize todos os arquivos finais dos seus eventos
                    </p>
                </div>

                {/* Barra de busca */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por trabalho ou nome do arquivo..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </CardContent>
                </Card>

                {loading ? (
                    <div className="flex justify-center py-24">
                        <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                    </div>
                ) : Object.keys(groupedByWork).length === 0 ? (
                    <Card>
                        <CardContent className="py-16 text-center">
                            <FileText className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                            <p className="text-lg font-semibold text-foreground mb-2">
                                Nenhum arquivo encontrado
                            </p>
                            <p className="text-muted-foreground">
                                Os arquivos finais aparecerão aqui quando forem disponibilizados
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-6">
                        {Object.entries(groupedByWork).map(([workId, group]) => (
                            <Card key={workId}>
                                <CardHeader>
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <CardTitle className="mb-2">{group.workTitle}</CardTitle>
                                            <CardDescription>
                                                {group.files.length} arquivo(s) disponível(is)
                                            </CardDescription>
                                        </div>
                                        <Badge
                                            variant={
                                                group.workStatus === 'CONCLUIDA'
                                                    ? 'default'
                                                    : group.workStatus === 'EM_ANDAMENTO'
                                                    ? 'secondary'
                                                    : 'outline'
                                            }
                                        >
                                            {group.workStatus === 'CONCLUIDA'
                                                ? 'Concluído'
                                                : group.workStatus === 'EM_ANDAMENTO'
                                                ? 'Em Andamento'
                                                : group.workStatus}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {group.files.map((file) => (
                                            <Card
                                                key={file.id}
                                                className="overflow-hidden hover:shadow-md transition-shadow"
                                            >
                                                <div className="aspect-video bg-muted relative">
                                                    <img
                                                        src={file.url}
                                                        alt={file.filename}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            const target = e.target as HTMLImageElement;
                                                            target.style.display = 'none';
                                                        }}
                                                    />
                                                    <div className="absolute inset-0 flex items-center justify-center bg-muted">
                                                        <ImageIcon className="h-12 w-12 text-muted-foreground" />
                                                    </div>
                                                </div>
                                                <CardContent className="p-4">
                                                    <p className="text-sm font-medium text-foreground mb-1 truncate">
                                                        {file.filename}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground mb-3">
                                                        {format(new Date(file.createdAt), "dd/MM/yyyy 'às' HH:mm", {
                                                            locale: ptBR,
                                                        })}
                                                    </p>
                                                    <Button
                                                        size="sm"
                                                        className="w-full"
                                                        onClick={() => handleDownload(file.url, file.filename)}
                                                    >
                                                        <Download className="h-4 w-4 mr-2" />
                                                        Baixar
                                                    </Button>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default function ArquivosFinaisPage() {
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

    return <ArquivosFinaisContent />;
}
