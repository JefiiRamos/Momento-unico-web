'use client';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { Bell, Clock, Check, CheckCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import Sidebarfreela from '../sidebarfreela/page';
import { toast } from 'react-toastify';

interface Notification {
    id: number;
    title: string;
    message: string;
    read: boolean;
    createdAt: string;
}

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [markingAsRead, setMarkingAsRead] = useState<number | null>(null);

    useEffect(() => {
        loadNotifications();

        // Atualização automática a cada 10 segundos
        const interval = setInterval(() => {
            loadNotifications();
        }, 10000);

        return () => clearInterval(interval);
    }, []);

    const loadNotifications = async () => {
        try {
            setError(null);
            const res = await fetch('/api/notifications');
            if (!res.ok) {
                throw new Error('Erro ao carregar notificações');
            }

            const data = await res.json();
            setNotifications(Array.isArray(data) ? data : []);
        } catch (err: any) {
            console.error('Erro ao carregar notificações:', err);
            setError('Não foi possível carregar as notificações.');
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (notificationId: number) => {
        if (markingAsRead === notificationId) return;

        try {
            setMarkingAsRead(notificationId);
            const res = await fetch(`/api/notifications/${notificationId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ read: true }),
            });

            if (!res.ok) {
                throw new Error('Erro ao marcar como lida');
            }

            // Atualizar estado local
            setNotifications((prev) =>
                prev.map((notif) =>
                    notif.id === notificationId ? { ...notif, read: true } : notif
                )
            );
        } catch (err: any) {
            console.error('Erro ao marcar notificação como lida:', err);
            toast.error('Erro ao marcar notificação como lida');
        } finally {
            setMarkingAsRead(null);
        }
    };

    const markAllAsRead = async () => {
        const unreadNotifications = notifications.filter((n) => !n.read);
        if (unreadNotifications.length === 0) return;

        try {
            await Promise.all(
                unreadNotifications.map((notif) =>
                    fetch(`/api/notifications/${notif.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ read: true }),
                    })
                )
            );

            setNotifications((prev) =>
                prev.map((notif) => ({ ...notif, read: true }))
            );
            toast.success('Todas as notificações foram marcadas como lidas');
        } catch (err: any) {
            console.error('Erro ao marcar todas como lidas:', err);
            toast.error('Erro ao marcar notificações como lidas');
        }
    };

    const unreadCount = notifications.filter((n) => !n.read).length;

    return (
        <div className="min-h-screen bg-background flex">
            <Sidebarfreela />

            <div className="flex-1 flex flex-col">
                <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                    <div className="flex items-center justify-between">
                        <h1 className="text-3xl font-bold text-foreground">
                            Notificações
                        </h1>
                        {unreadCount > 0 && (
                            <div className="flex items-center gap-4">
                                <span className="text-sm text-muted-foreground">
                                    {unreadCount} não {unreadCount === 1 ? 'lida' : 'lidas'}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={markAllAsRead}
                                    disabled={unreadCount === 0}
                                >
                                    <CheckCheck className="h-4 w-4 mr-2" />
                                    Marcar todas como lidas
                                </Button>
                            </div>
                        )}
                    </div>

                    <Card className="border-border">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Bell className="h-5 w-5" />
                                Central de Notificações
                            </CardTitle>
                            <CardDescription>
                                Acompanhe todas as atualizações e eventos importantes da plataforma.
                                Atualiza automaticamente a cada 10 segundos.
                            </CardDescription>
                        </CardHeader>

                        <CardContent>
                            {loading ? (
                                <div className="flex justify-center py-12">
                                    <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                                </div>
                            ) : error ? (
                                <div className="text-center py-12 text-destructive">
                                    <p className="font-medium">{error}</p>
                                    <Button
                                        variant="outline"
                                        className="mt-4"
                                        onClick={loadNotifications}
                                    >
                                        Tentar novamente
                                    </Button>
                                </div>
                            ) : notifications.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                                    <Bell className="h-16 w-16 text-muted-foreground/50 mb-4" />
                                    <h3 className="text-lg font-semibold text-foreground mb-2">
                                        Nenhuma notificação disponível
                                    </h3>
                                    <p className="text-sm">
                                        Você ainda não possui notificações no momento.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {notifications.map((notification) => {
                                        const timeAgo = formatDistanceToNow(
                                            new Date(notification.createdAt),
                                            {
                                                addSuffix: true,
                                                locale: ptBR,
                                            }
                                        );
                                        const fullDate = format(
                                            new Date(notification.createdAt),
                                            "dd 'de' MMMM 'às' HH:mm",
                                            { locale: ptBR }
                                        );

                                        return (
                                            <div
                                                key={notification.id}
                                                className={`flex flex-col gap-3 rounded-lg border p-4 transition-all hover:shadow-md ${
                                                    !notification.read
                                                        ? 'bg-primary/5 border-primary/30 shadow-sm'
                                                        : 'bg-background border-border'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <h3
                                                                className={`font-semibold ${
                                                                    !notification.read
                                                                        ? 'text-foreground'
                                                                        : 'text-foreground/80'
                                                                }`}
                                                            >
                                                                {notification.title}
                                                            </h3>
                                                            {!notification.read && (
                                                                <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                                                            )}
                                                        </div>
                                                        <p className="text-sm text-muted-foreground leading-relaxed">
                                                            {notification.message}
                                                        </p>
                                                    </div>
                                                    {!notification.read && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                markAsRead(notification.id)
                                                            }
                                                            disabled={
                                                                markingAsRead ===
                                                                notification.id
                                                            }
                                                            className="shrink-0"
                                                        >
                                                            <Check className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>

                                                <div className="flex items-center justify-between pt-2 border-t border-border/50">
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <Clock className="h-3 w-3" />
                                                        <span title={fullDate}>
                                                            {timeAgo}
                                                        </span>
                                                    </div>
                                                    {notification.read && (
                                                        <span className="text-xs text-muted-foreground/70 flex items-center gap-1">
                                                            <CheckCheck className="h-3 w-3" />
                                                            Lida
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
