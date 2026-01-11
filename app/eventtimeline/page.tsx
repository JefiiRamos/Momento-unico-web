'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Sidebarclient from '../sidebarclient/page';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Calendar, Clock, MapPin, User, Camera } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

type TimelineEvent = {
    id: number;
    title: string;
    date: string;
    status: string;
    description?: string;
    photographer?: string;
    location?: string;
    images?: number;
};

export default function EventTimelinePage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [events, setEvents] = useState<TimelineEvent[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            router.push('/sigin');
            return;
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
        const timelineEvents: TimelineEvent[] = data.map((work: any) => {
            // Converter data de DD/MM/YYYY para Date
            let eventDate = new Date();
            if (work.dueDate) {
                // Tentar parsear DD/MM/YYYY
                if (typeof work.dueDate === 'string' && work.dueDate.includes('/')) {
                    const [day, month, year] = work.dueDate.split('/').map(Number);
                    if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
                        eventDate = new Date(year, month - 1, day);
                    }
                } else {
                    eventDate = new Date(work.dueDate);
                }
            } else if (work.createdAt) {
                eventDate = new Date(work.createdAt);
            }
            
            return {
                id: work.id,
                title: work.title,
                date: eventDate.toISOString(),
                status: work.status,
                description: work.description || work.details || '',
                photographer: work.freelancer?.user?.name || 'Não atribuído',
                location: work.location || 'Local não informado',
                images: work.images?.length || 0,
            };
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
                            {events.map((event, index) => (
                                <div key={event.id} className="relative flex gap-6">
                                    {/* Ponto da timeline */}
                                    <div className="relative z-10 flex-shrink-0">
                                        <div
                                            className={`w-16 h-16 rounded-full ${getStatusColor(event.status)} flex items-center justify-center border-4 border-background`}
                                        >
                                            <Calendar className="h-8 w-8 text-primary-foreground" />
                                        </div>
                                    </div>

                                    {/* Conteúdo do evento */}
                                    <Card className="flex-1">
                                        <CardHeader>
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <CardTitle className="mb-2">{event.title}</CardTitle>
                                                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                                        <div className="flex items-center gap-2">
                                                            <Clock className="h-4 w-4" />
                                                            {format(new Date(event.date), "dd 'de' MMMM 'de' yyyy", {
                                                                locale: ptBR,
                                                            })}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <User className="h-4 w-4" />
                                                            {event.photographer}
                                                        </div>
                                                        {event.location && (
                                                            <div className="flex items-center gap-2">
                                                                <MapPin className="h-4 w-4" />
                                                                {event.location}
                                                            </div>
                                                        )}
                                                        {event.images > 0 && (
                                                            <div className="flex items-center gap-2">
                                                                <Camera className="h-4 w-4" />
                                                                {event.images} foto(s)
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                {getStatusBadge(event.status)}
                                            </div>
                                        </CardHeader>
                                        {event.description && (
                                            <CardContent>
                                                <p className="text-muted-foreground">{event.description}</p>
                                            </CardContent>
                                        )}
                                    </Card>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
