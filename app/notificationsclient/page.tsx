'use client';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { Clock } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebarclient from '../sidebarclient/page';

interface Notification {
    id: number;
    title: string;
    message: string;
    read: boolean;
    createdAt: string;
}

export default function NotificationsPage() {
    const router = useRouter();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Função para determinar a rota baseada no tipo de notificação
    const getNotificationRoute = (notification: Notification): string | null => {
        const title = notification.title.toLowerCase();
        const message = notification.message.toLowerCase();

        // Notificações de suporte
        if (title.includes('ticket') || title.includes('suporte') || message.includes('ticket') || message.includes('solicitação')) {
            return '/suporte';
        }

        // Notificações de trabalho
        if (title.includes('trabalho') || message.includes('trabalho')) {
            return '/eventtimeline'; // Linha do tempo onde aparecem os trabalhos
        }

        // Notificações de pagamento
        if (title.includes('pagamento') || message.includes('pagamento')) {
            return '/profileclient'; // Página de perfil onde podem ver informações de pagamento
        }

        // Se não identificar, retorna null (não redireciona)
        return null;
    };

    useEffect(() => {
        async function loadNotifications() {
            try {
                setLoading(true);
                setError(null);

                const res = await fetch('/api/notifications');
                if (!res.ok) {
                    throw new Error('Erro ao carregar notificações');
                }

                const data = await res.json();
                const notificationsArray = Array.isArray(data) ? data : [];
                
                // Remove duplicatas baseado no ID (segurança extra no frontend)
                const uniqueNotifications = notificationsArray.filter(
                    (notification, index, self) =>
                        index === self.findIndex((n) => 
                            n.id === notification.id && 
                            n.title === notification.title &&
                            n.message === notification.message &&
                            n.createdAt === notification.createdAt
                        )
                );
                
                setNotifications(uniqueNotifications);
            } catch (err: any) {
                console.error('Erro ao carregar notificações:', err);
                setError('Não foi possível carregar as notificações.');
            } finally {
                setLoading(false);
            }
        }

        loadNotifications();
    }, []);

    return (
        <div className="min-h-screen bg-background flex">
            <Sidebarclient />

            <div className="flex-1 flex flex-col">
                <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                    <div className="flex items-center justify-center">
                        <h1 className="text-3xl font-bold text-foreground text-center">
                            Notificações
                        </h1>
                    </div>

                    <Card className="border-border">
                        <CardHeader>
                            <CardTitle>Central de Notificações</CardTitle>
                            <CardDescription>
                                Acompanhe todas as atualizações e eventos
                                importantes da plataforma
                            </CardDescription>
                        </CardHeader>

                        <CardContent>
                            {loading ? (
                                <div className="flex justify-center py-8">
                                    <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                                </div>
                            ) : error ? (
                                <div className="text-center py-8 text-destructive">
                                    <p>{error}</p>
                                </div>
                            ) : notifications.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                                    <h3 className="text-lg font-semibold text-foreground mb-2">
                                        Nenhuma notificação disponível
                                    </h3>
                                    <p className="text-sm">
                                        Este cliente ainda não possui
                                        notificações no momento.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {notifications.map((notification) => {
                                        const route = getNotificationRoute(notification);
                                        
                                        return (
                                        <div
                                            key={notification.id}
                                            onClick={async () => {
                                                // Marcar como lida
                                                if (!notification.read) {
                                                    try {
                                                        const res = await fetch(`/api/notifications/${notification.id}`, {
                                                            method: 'PATCH',
                                                            headers: { 'Content-Type': 'application/json' },
                                                            body: JSON.stringify({ read: true }),
                                                        });
                                                        if (res.ok) {
                                                            setNotifications(prev =>
                                                                prev.map(n =>
                                                                    n.id === notification.id ? { ...n, read: true } : n
                                                                )
                                                            );
                                                        }
                                                    } catch (err) {
                                                        console.error('Erro ao marcar notificação como lida:', err);
                                                    }
                                                }

                                                // Redirecionar para a página relevante
                                                if (route) {
                                                    router.push(route);
                                                }
                                            }}
                                            className={`flex flex-col gap-2 rounded-lg border border-border p-4 transition-colors cursor-pointer hover:bg-muted/50 ${
                                                !notification.read ? 'bg-primary/5 border-primary/20' : ''
                                            }`}
                                        >
                                            <h3 className="font-semibold text-foreground">
                                                {notification.title}
                                            </h3>

                                            <p className="text-sm text-muted-foreground">
                                                {notification.message}
                                            </p>

                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Clock className="h-3 w-3" />
                                                <span>
                                                    {format(
                                                        new Date(notification.createdAt),
                                                        "dd 'de' MMMM 'às' HH:mm",
                                                        { locale: ptBR }
                                                    )}
                                                </span>
                                                {!notification.read && (
                                                    <span className="ml-auto px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-medium">
                                                        Nova
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </main>
            </div>
        </div>
    );
}
