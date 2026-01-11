'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Sidebar from "@/app/sidebar/page"
import { Clock } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale/pt-BR'

interface Notification {
  id: number;
  title: string;
  message: string;
  createdAt: string; // Vem como string da API
  read: boolean;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/notifications');
        if (!response.ok) {
          throw new Error('Falha ao buscar notificações');
        }
        const data = await response.json();
        setNotifications(data);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchNotifications();

    // Polling para atualizar notificações a cada 5 segundos
    const interval = setInterval(() => {
      fetchNotifications();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <div className="flex items-center justify-center">
            <h1 className="text-3xl font-bold text-foreground text-center">Notificações</h1>
          </div>
          
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Central de Notificações</CardTitle>
              <CardDescription>
                Acompanhe todas as atualizações e eventos importantes da plataforma
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoading ? (
                  <p className="text-center text-muted-foreground">Carregando...</p>
                ) : notifications.length === 0 ? (
                  <p className="text-center text-muted-foreground">Nenhuma notificação encontrada.</p>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`flex flex-col gap-2 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50 ${
                        !notification.read ? 'bg-muted/20' : ''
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
                          {format(new Date(notification.createdAt), "dd 'de' MMMM 'às' HH:mm", { locale: ptBR })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}
