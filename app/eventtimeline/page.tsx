'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Sidebarclient from '../sidebarclient/page';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Calendar, Clock, MapPin, User, Camera, PlusCircle, CheckCircle2, Edit, AlertCircle, Info } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

type TimelineEvent = {
    id: number;
    title: string;
    date: string;
    createdAt: string;
    status: string;
    eventType: 'created' | 'updated' | 'completed' | 'assigned';
    description?: string;
    photographer?: string;
    location?: string;
    images?: number;
    urgency?: string;
    difficulty?: string;
    dueDate?: string;
    details?: string;
    technicalDescription?: string;
};

function EventTimelineContent() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [events, setEvents] = useState<TimelineEvent[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            // Aguarda um pouco antes de redirecionar para dar tempo da sessão ser criada após login
            const timeoutId = setTimeout(async () => {
                // Tenta buscar a sessão diretamente antes de redirecionar
                try {
                    const sessionRes = await fetch('/api/auth/session', {
                        credentials: 'include',
                        cache: 'no-store',
                    });
                    
                    if (sessionRes.ok) {
                        const sessionData = await sessionRes.json();
                        // Se encontrou sessão, não redireciona
                        if (sessionData?.user) {
                            return;
                        }
                    }
                } catch (error) {
                    console.warn('Erro ao verificar sessão:', error);
                }
                
                // Só redireciona se realmente não houver sessão após todas as tentativas
                router.push('/sigin');
            }, 3000);
            
            return () => clearTimeout(timeoutId);
        }

        loadEvents();
    }, [status, session, router]);

    const loadEvents = async () => {
        try {
            setLoading(true);
            
            // Usar a API específica para clientes buscar seus trabalhos
            const response = await fetch('/api/works/client');
            
            if (!response.ok) {
                console.error('Erro ao buscar eventos:', response.statusText);
                setLoading(false);
                return;
            }
            
            const worksData = await response.json();
            processWorksData(worksData);
        } catch (error) {
            console.error('Erro ao carregar eventos:', error);
        } finally {
            setLoading(false);
        }
    };
    
    const processWorksData = (data: any[]) => {
        const timelineEvents: TimelineEvent[] = [];
        
        data.forEach((work: any) => {
            const createdAt = work.createdAt ? new Date(work.createdAt) : new Date();
            const hasImages = (work.images?.length || 0) > 0;
            const hasAttachments = (work.attachments?.length || 0) > 0;
            const totalImages = (work.images?.length || 0) + 
                (work.attachments?.filter((att: any) => 
                    att.mimeType?.startsWith('image/') || 
                    /\.(jpg|jpeg|png|gif|webp|heic|heif|bmp|svg)$/i.test(att.filename || '')
                )?.length || 0);
            
            // Evento 1: Criação do trabalho
            timelineEvents.push({
                id: work.id,
                title: work.title,
                date: createdAt.toISOString(),
                createdAt: createdAt.toISOString(),
                status: work.status || 'ABERTA',
                eventType: 'created',
                description: work.details || work.description || '',
                photographer: work.freelancer?.user?.name || 'Não atribuído',
                location: work.location || 'Local não informado',
                images: totalImages,
                urgency: work.urgency,
                difficulty: work.difficulty,
                dueDate: work.dueDate,
                technicalDescription: work.technicalDescription,
            });
            
            // Evento 2: Se foi atribuído a um freelancer (só mostrar se não foi criado já atribuído)
            // Vamos assumir que se foi criado com freelancer, não precisa de evento separado
            // Mas se o status mudou para EM_ANDAMENTO, pode indicar que foi atribuído depois
            if (work.status === 'EM_ANDAMENTO' && work.freelancer?.user?.name && work.freelancer?.user?.name !== 'Não atribuído') {
                timelineEvents.push({
                    id: work.id * 1000 + 1, // ID único para evento de atribuição
                    title: work.title,
                    date: createdAt.toISOString(),
                    createdAt: createdAt.toISOString(),
                    status: 'EM_ANDAMENTO',
                    eventType: 'assigned',
                    description: `O fotógrafo ${work.freelancer.user.name} foi atribuído e começou a trabalhar neste projeto.`,
                    photographer: work.freelancer.user.name,
                    location: work.location || 'Local não informado',
                    images: totalImages,
                    urgency: work.urgency,
                    difficulty: work.difficulty,
                    dueDate: work.dueDate,
                });
            }
            
            // Evento 3: Se foi concluído
            if (work.status === 'CONCLUIDA') {
                const completionDescription = hasImages 
                    ? work.observation || `Trabalho finalizado com sucesso! ${totalImages} foto(s) foram enviada(s) e estão disponíveis para visualização.`
                    : work.observation || 'Trabalho marcado como concluído.';
                
                timelineEvents.push({
                    id: work.id * 1000 + 2, // ID único para evento de conclusão
                    title: work.title,
                    date: createdAt.toISOString(),
                    createdAt: createdAt.toISOString(),
                    status: 'CONCLUIDA',
                    eventType: 'completed',
                    description: completionDescription,
                    photographer: work.freelancer?.user?.name || 'Não atribuído',
                    location: work.location || 'Local não informado',
                    images: totalImages,
                    urgency: work.urgency,
                    difficulty: work.difficulty,
                    dueDate: work.dueDate,
                });
            }
        });
        
        // Ordenar por data (mais recente primeiro)
        timelineEvents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setEvents(timelineEvents);
    };

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { label: string; variant: string }> = {
            ABERTA: { label: 'Aberto', variant: 'default' },
            EM_ANDAMENTO: { label: 'Em Andamento', variant: 'secondary' },
            CONCLUIDA: { label: 'Concluído', variant: 'outline' },
            PENDENTE: { label: 'Pendente', variant: 'destructive' },
        };

        const statusInfo = statusMap[status] || { label: status, variant: 'default' };
        return <Badge variant={statusInfo.variant as any}>{statusInfo.label}</Badge>;
    };

    const getStatusColor = (status: string) => {
        const colorMap: Record<string, string> = {
            ABERTA: 'bg-primary',
            EM_ANDAMENTO: 'bg-primary/50',
            CONCLUIDA: 'bg-green-500',
            PENDENTE: 'bg-yellow-500',
        };
        return colorMap[status] || 'bg-muted';
    };

    const getEventIcon = (eventType: string, status: string) => {
        switch (eventType) {
            case 'created':
                return <PlusCircle className="h-8 w-8 text-white" />;
            case 'assigned':
                return <User className="h-8 w-8 text-white" />;
            case 'completed':
                return <CheckCircle2 className="h-8 w-8 text-white" />;
            case 'updated':
                return <Edit className="h-8 w-8 text-white" />;
            default:
                return <Calendar className="h-8 w-8 text-white" />;
        }
    };

    const getEventTitle = (event: TimelineEvent) => {
        switch (event.eventType) {
            case 'created':
                return `Novo trabalho criado: ${event.title}`;
            case 'assigned':
                return `${event.title} - Atribuído`;
            case 'completed':
                return `${event.title} - Concluído`;
            case 'updated':
                return `${event.title} - Atualizado`;
            default:
                return event.title;
        }
    };

    const getEventDescription = (event: TimelineEvent) => {
        const baseDescription = event.description || '';
        
        switch (event.eventType) {
            case 'created':
                if (baseDescription) {
                    return baseDescription;
                }
                return 'Um novo trabalho foi criado e adicionado à sua lista de eventos. Aguarde a atribuição de um fotógrafo.';
            case 'assigned':
                return baseDescription || `O fotógrafo ${event.photographer} foi atribuído a este trabalho e começou a trabalhar.`;
            case 'completed':
                if (baseDescription && baseDescription.includes('foto')) {
                    return baseDescription;
                }
                const imageText = (event.images || 0) > 0 
                    ? ` ${event.images} foto(s) foram enviada(s) e estão disponíveis para visualização.`
                    : '';
                return baseDescription || `Trabalho finalizado com sucesso!${imageText}`;
            case 'updated':
                return baseDescription || 'Informações do trabalho foram atualizadas pelo administrador.';
            default:
                return baseDescription;
        }
    };

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarclient />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Linha do Tempo do Evento</h1>
                    <p className="text-muted-foreground">
                        Acompanhe o progresso dos seus eventos em tempo real
                    </p>
                </div>

                {loading ? (
                    <div className="flex justify-center py-24">
                        <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                    </div>
                ) : events.length === 0 ? (
                    <Card>
                        <CardContent className="py-16 text-center">
                            <Calendar className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                            <p className="text-lg font-semibold text-foreground mb-2">
                                Nenhum evento encontrado
                            </p>
                            <p className="text-muted-foreground">
                                Seus eventos aparecerão aqui quando forem criados
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="relative">
                        {/* Linha vertical da timeline */}
                        <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-border" />

                        <div className="space-y-8">
                            {events.map((event, index) => {
                                const timeAgo = formatDistanceToNow(new Date(event.createdAt), {
                                    addSuffix: true,
                                    locale: ptBR,
                                });
                                
                                return (
                                    <div key={event.id} className="relative flex gap-6">
                                        {/* Ponto da timeline */}
                                        <div className="relative z-10 flex-shrink-0">
                                            <div
                                                className={`w-16 h-16 rounded-full ${getStatusColor(event.status)} flex items-center justify-center border-4 border-background shadow-lg`}
                                            >
                                                {getEventIcon(event.eventType, event.status)}
                                            </div>
                                        </div>

                                        {/* Conteúdo do evento */}
                                        <Card className="flex-1 hover:shadow-lg transition-shadow">
                                            <CardHeader>
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="flex-1 min-w-0">
                                                        <CardTitle className="mb-3 text-xl">
                                                            {getEventTitle(event)}
                                                        </CardTitle>
                                                        
                                                        {/* Informações principais */}
                                                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-3">
                                                            <div className="flex items-center gap-2" title={format(new Date(event.date), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}>
                                                                <Clock className="h-4 w-4" />
                                                                <span className="font-medium">{format(new Date(event.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
                                                                <span className="text-xs">({timeAgo})</span>
                                                            </div>
                                                            {event.photographer && event.photographer !== 'Não atribuído' && (
                                                                <div className="flex items-center gap-2">
                                                                    <User className="h-4 w-4" />
                                                                    <span>{event.photographer}</span>
                                                                </div>
                                                            )}
                                                            {event.location && event.location !== 'Local não informado' && (
                                                                <div className="flex items-center gap-2">
                                                                    <MapPin className="h-4 w-4" />
                                                                    <span className="max-w-xs truncate">{event.location}</span>
                                                                </div>
                                                            )}
                                                            {(event.images || 0) > 0 && (
                                                                <div className="flex items-center gap-2 text-primary">
                                                                    <Camera className="h-4 w-4" />
                                                                    <span className="font-medium">{event.images} foto(s)</span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Informações adicionais */}
                                                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-2">
                                                            {event.dueDate && event.dueDate !== '01/01/2000' && (
                                                                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted/50">
                                                                    <AlertCircle className="h-3 w-3" />
                                                                    <span>Prazo: {event.dueDate}</span>
                                                                </div>
                                                            )}
                                                            {event.urgency && (
                                                                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted/50">
                                                                    <Info className="h-3 w-3" />
                                                                    <span>Urgência: {event.urgency}</span>
                                                                </div>
                                                            )}
                                                            {event.difficulty && (
                                                                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted/50">
                                                                    <Info className="h-3 w-3" />
                                                                    <span>Dificuldade: {event.difficulty}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex-shrink-0">
                                                        {getStatusBadge(event.status)}
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            
                                            <CardContent className="space-y-4">
                                                {/* Descrição do evento */}
                                                <div className="p-3 bg-muted/30 rounded-lg border border-border/50">
                                                    <p className="text-sm text-foreground leading-relaxed">
                                                        {getEventDescription(event)}
                                                    </p>
                                                </div>

                                                {/* Descrição técnica se houver */}
                                                {event.technicalDescription && (
                                                    <div className="space-y-2">
                                                        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                                            Descrição Técnica
                                                        </h4>
                                                        <p className="text-sm text-muted-foreground leading-relaxed">
                                                            {event.technicalDescription}
                                                        </p>
                                                    </div>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default function EventTimelinePage() {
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

    return <EventTimelineContent />;
}
