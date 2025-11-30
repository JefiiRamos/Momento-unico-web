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
import { useState } from 'react';
import Sidebarclient from '../sidebarclient/page';

interface Notification {
    id: string;
    title: string;
    description: string;
    timestamp: Date;
}

export default function NotificationsPage() {
    // ✅ SEM MOCK — estado vazio por padrão
    const [notifications] = useState<Notification[]>([]);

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
                            {notifications.length === 0 ? (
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
                                    {notifications.map((notification) => (
                                        <div
                                            key={notification.id}
                                            className="flex flex-col gap-2 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                                        >
                                            <h3 className="font-semibold text-foreground">
                                                {notification.title}
                                            </h3>

                                            <p className="text-sm text-muted-foreground">
                                                {notification.description}
                                            </p>

                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Clock className="h-3 w-3" />
                                                <span>
                                                    {format(
                                                        new Date(
                                                            notification.timestamp
                                                        ),
                                                        "dd 'de' MMMM 'às' HH:mm",
                                                        { locale: ptBR }
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </main>
            </div>
        </div>
    );
}
