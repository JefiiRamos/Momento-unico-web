'use client';

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import Sidebarclient from '../sidebarclient/page';
import { Download, Image as ImageIcon, Search, FileText, Calendar, Eye } from 'lucide-react';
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

function FileCard({ file, onDownload, onView }: { file: WorkFile; onDownload: (url: string, filename: string) => void; onView: (file: WorkFile) => void }) {
    const [imageError, setImageError] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);

    return (
        <Card className="overflow-hidden hover:shadow-md transition-shadow">
            <div className="aspect-video bg-muted relative overflow-hidden group">
                {!imageError ? (
                    <img
                        src={file.url}
                        alt={file.filename}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                        onError={() => {
                            setImageError(true);
                            setImageLoading(false);
                        }}
                        onLoad={() => setImageLoading(false)}
                    />
                ) : null}
                {imageLoading && !imageError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-muted">
                        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                    </div>
                )}
                {imageError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-muted">
                        <ImageIcon className="h-12 w-12 text-muted-foreground" />
                    </div>
                )}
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
                <div className="flex gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => onView(file)}
                    >
                        <Eye className="h-4 w-4 mr-2" />
                        Visualizar
                    </Button>
                    <Button
                        size="sm"
                        className="flex-1"
                        disabled={downloading}
                        onClick={async () => {
                            setDownloading(true);
                            try {
                                await onDownload(file.url, file.filename);
                            } finally {
                                setTimeout(() => setDownloading(false), 1000);
                            }
                        }}
                    >
                        {downloading ? (
                            <>
                                <div className="h-4 w-4 mr-2 rounded-full border-2 border-white border-t-transparent animate-spin" />
                                Baixando...
                            </>
                        ) : (
                            <>
                                <Download className="h-4 w-4 mr-2" />
                                Baixar
                            </>
                        )}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function ArquivosFinaisContent() {
    const [files, setFiles] = useState<WorkFile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedFile, setSelectedFile] = useState<WorkFile | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        loadFiles();
    }, []);

    const loadFiles = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/works/client');
            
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

    const handleDownload = async (url: string, filename: string) => {
        try {
            // Usa a API proxy para fazer download (resolve problemas de CORS)
            const response = await fetch('/api/whatsapp/download-file', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    fileUrl: url,
                    filename: filename
                }),
            });

            if (!response.ok) {
                throw new Error('Falha ao baixar arquivo');
            }

            // Obtém o blob da resposta
            const blob = await response.blob();
            
            // Cria um URL temporário para o blob
            const blobUrl = window.URL.createObjectURL(blob);
            
            // Cria um link de download
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = filename;
            link.style.display = 'none';
            link.setAttribute('download', filename);
            
            // Adiciona ao body, clica e remove
            document.body.appendChild(link);
            link.click();
            
            // Aguarda um pouco antes de limpar para garantir que o download iniciou
            setTimeout(() => {
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
            }, 100);
        } catch (error) {
            console.error('Erro ao baixar arquivo:', error);
            // Fallback: tenta fazer download direto
            try {
                const response = await fetch(url, {
                    method: 'GET',
                    mode: 'cors',
                });
                
                if (response.ok) {
                    const blob = await response.blob();
                    const blobUrl = window.URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = blobUrl;
                    link.download = filename;
                    link.style.display = 'none';
                    document.body.appendChild(link);
                    link.click();
                    setTimeout(() => {
                        document.body.removeChild(link);
                        window.URL.revokeObjectURL(blobUrl);
                    }, 100);
                } else {
                    throw new Error('Falha ao baixar arquivo');
                }
            } catch (fallbackError) {
                console.error('Erro no fallback:', fallbackError);
                alert('Erro ao baixar arquivo. Tente novamente.');
            }
        }
    };

    const handleView = (file: WorkFile) => {
        setSelectedFile(file);
        setIsModalOpen(true);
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
                                            <FileCard key={file.id} file={file} onDownload={handleDownload} onView={handleView} />
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* Modal de visualização da imagem */}
                <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                    <DialogContent className="max-w-[95vw] w-full h-[95vh] max-h-[95vh] p-0 gap-0 flex flex-col">
                        <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0">
                            <DialogTitle className="text-xl">
                                {selectedFile?.filename}
                            </DialogTitle>
                        </DialogHeader>
                        <div className="relative w-full flex-1 bg-black/5 flex items-center justify-center p-6 overflow-auto">
                            {selectedFile && (
                                <img
                                    src={selectedFile.url}
                                    alt={selectedFile.filename}
                                    className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
                                />
                            )}
                        </div>
                    </DialogContent>
                </Dialog>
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
