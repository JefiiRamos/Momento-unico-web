'use client';

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, Calendar, Users, Briefcase, CheckCircle2, Clock, MapPin, Camera } from 'lucide-react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Sidebarclient from '../sidebarclient/page';

interface NextEvent {
    title: string;
    photographer: string;
    date: string;
    location: string;
}

interface RecentMoment {
    id: string;
    title: string;
    date: string;
    coverImage: string;
}

interface DashboardStats {
    totalWorks: number;
    worksInProgress: number;
    completedWorks: number;
    unreadNotifications: number;
}

export default function ClientDashboardPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [nextEvent, setNextEvent] = useState<NextEvent | null>(null);
    const [recentMoments, setRecentMoments] = useState<RecentMoment[]>([]);
    const [stats, setStats] = useState<DashboardStats>({
        totalWorks: 0,
        worksInProgress: 0,
        completedWorks: 0,
        unreadNotifications: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            router.push('/sigin');
            return;
        }

        // Buscar dados do dashboard
        const loadDashboardData = async () => {
            try {
                setLoading(true);
                const res = await fetch('/api/dashboard/client');
                
                if (!res.ok) {
                    console.error('Erro ao buscar dados do dashboard');
                    return;
                }

                const data = await res.json();
                setNextEvent(data.nextEvent);
                setRecentMoments(data.recentMoments || []);
                setStats(data.stats || {
                    totalWorks: 0,
                    worksInProgress: 0,
                    completedWorks: 0,
                    unreadNotifications: 0,
                });
            } catch (error) {
                console.error('Erro ao carregar dashboard:', error);
            } finally {
                setLoading(false);
            }
        };

        loadDashboardData();
    }, [status, session, router]);

    if (status === 'loading' || loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarclient />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                {/* Header */}
                <div className="space-y-2">
                    <h1 className="text-4xl font-bold text-foreground">
                        Olá, {session?.user?.name}! 👋
                    </h1>
                    <p className="text-muted-foreground text-lg">
                        Bem-vinda ao seu painel. Acompanhe seus trabalhos e momentos especiais.
                    </p>
                </div>

                {/* Estatísticas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground mb-1">
                                        Total de Trabalhos
                                    </p>
                                    <p className="text-3xl font-bold text-foreground">
                                        {stats.totalWorks}
                                    </p>
                                </div>
                                <div className="h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                                    <Briefcase className="h-6 w-6 text-blue-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground mb-1">
                                        Em Andamento
                                    </p>
                                    <p className="text-3xl font-bold text-foreground">
                                        {stats.worksInProgress}
                                    </p>
                                </div>
                                <div className="h-12 w-12 rounded-full bg-amber-500/10 flex items-center justify-center">
                                    <Clock className="h-6 w-6 text-amber-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground mb-1">
                                        Concluídos
                                    </p>
                                    <p className="text-3xl font-bold text-foreground">
                                        {stats.completedWorks}
                                    </p>
                                </div>
                                <div className="h-12 w-12 rounded-full bg-emerald-500/10 flex items-center justify-center">
                                    <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Link href="/eventsclient">
                        <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground mb-1">
                                            Notificações
                                        </p>
                                        <p className="text-3xl font-bold text-foreground">
                                            {stats.unreadNotifications}
                                        </p>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {stats.unreadNotifications === 1 ? 'não lida' : 'não lidas'}
                                        </p>
                                    </div>
                                    <div className="h-12 w-12 rounded-full bg-purple-500/10 flex items-center justify-center relative">
                                        <Bell className="h-6 w-6 text-purple-600" />
                                        {stats.unreadNotifications > 0 && (
                                            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
                                                {stats.unreadNotifications > 9 ? '9+' : stats.unreadNotifications}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </Link>
                </div>

                {/* Próximo Evento e Ações Rápidas */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Próximo Evento */}
                    <div className="lg:col-span-2">
                        {nextEvent ? (
                            <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-primary/20 hover:shadow-lg transition-shadow">
                                <CardHeader className="pb-4">
                                    <CardTitle className="flex items-center gap-2 text-primary text-xl">
                                        <Calendar className="h-6 w-6" />
                                        Seu Próximo Evento
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <h3 className="text-2xl font-bold text-foreground mb-2">
                                            {nextEvent.title}
                                        </h3>
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <Camera className="h-4 w-4" />
                                            <span className="font-medium text-foreground">
                                                {nextEvent.photographer}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/50">
                                        <div className="flex items-start gap-3">
                                            <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0">
                                                <Calendar className="h-5 w-5 text-purple-600" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                                                    Data
                                                </p>
                                                <p className="text-sm font-semibold text-foreground">
                                                    {nextEvent.date}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                                                <MapPin className="h-5 w-5 text-green-600" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                                                    Localização
                                                </p>
                                                <p className="text-sm font-semibold text-foreground">
                                                    {nextEvent.location}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-primary/20">
                                <CardHeader className="pb-4">
                                    <CardTitle className="flex items-center gap-2 text-primary text-xl">
                                        <Calendar className="h-6 w-6" />
                                        Seu Próximo Evento
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <div className="h-16 w-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                                            <Calendar className="h-8 w-8 text-muted-foreground" />
                                        </div>
                                        <p className="text-muted-foreground font-medium">
                                            Você não possui eventos agendados no momento.
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Ações Rápidas */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-foreground">Ações Rápidas</h3>
                        <div className="space-y-3">
                            <Link href="/eventsclient">
                                <Card className="h-full p-4 hover:bg-accent hover:border-primary/20 transition-all cursor-pointer group">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-lg bg-purple-500/10 group-hover:bg-purple-500/20 flex items-center justify-center shrink-0 transition-colors">
                                            <Bell className="h-5 w-5 text-purple-600" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold text-sm text-foreground">
                                                Notificações
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Veja suas notificações
                                            </p>
                                        </div>
                                    </div>
                                </Card>
                            </Link>
                            <Link href="/profileclient">
                                <Card className="h-full p-4 hover:bg-accent hover:border-primary/20 transition-all cursor-pointer group">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-lg bg-blue-500/10 group-hover:bg-blue-500/20 flex items-center justify-center shrink-0 transition-colors">
                                            <Avatar className="h-5 w-5">
                                                <AvatarFallback className="text-xs">
                                                    {session?.user?.name?.charAt(0).toUpperCase() || 'U'}
                                                </AvatarFallback>
                                            </Avatar>
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold text-sm text-foreground">
                                                Meu Perfil
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Editar informações
                                            </p>
                                        </div>
                                    </div>
                                </Card>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Momentos Recentes */}
                {recentMoments.length > 0 && (
                    <div>
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold text-foreground">
                                Momentos Recentes
                            </h2>
                            <Link
                                href="#"
                                className="text-sm text-primary hover:underline font-medium"
                            >
                                Ver todos
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {recentMoments.map((moment) => (
                                <Link href="#" key={moment.id}>
                                    <Card className="overflow-hidden group hover:shadow-lg transition-all cursor-pointer">
                                        <div className="relative aspect-video">
                                            <Image
                                                src={moment.coverImage}
                                                alt={moment.title}
                                                fill
                                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                        <CardContent className="p-4">
                                            <h4 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                                                {moment.title}
                                            </h4>
                                            <p className="text-sm text-muted-foreground">
                                                {moment.date}
                                            </p>
                                        </CardContent>
                                    </Card>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
