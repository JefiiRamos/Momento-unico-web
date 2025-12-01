'use client';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Briefcase, Calendar, CheckCircle, Smile, Star } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import Sidebarfreela from '../sidebarfreela/page';

/* =========================
  TIPAGENS
========================= */
type Work = {
    id: number;
    title: string;
    client?: string | null;
    status?: string | null;
    dueDate?: string | null;
};

type Activity = {
    id: number;
    icon: any;
    text: string;
    time: string;
};

type TodoItem = {
    id: number;
    text: string;
};

export default function FreelancerDashboardPage() {
    const { data: session, status } = useSession();
    const router = useRouter();

    const [works, setWorks] = useState<Work[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [todos, setTodos] = useState<TodoItem[]>([]); // ✅ TAREFAS
    const [loadingWorks, setLoadingWorks] = useState(true);

    /* =========================
    AUTENTICAÇÃO + LOAD
  ========================= */
    useEffect(() => {
        if (status === 'loading') return;
        if (!session) return router.push('/sigin');

        const load = async () => {
            try {
                const res = await fetch('/api/works/freela');
                const data = await res.json();
                setWorks(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error(err);
            } finally {
                setLoadingWorks(false);
            }
        };

        load();

        // 🔹 POR ENQUANTO SEM TAREFAS VINDAS DO BACK
        setTodos([]); // quando quiser, você troca pela API
        setActivities([]);
    }, [status, session, router]);

    /* =========================
    CONTADORES
  ========================= */
    const activeWorks = works.filter(
        (w) => w.status?.toUpperCase() !== 'CONCLUIDA'
    ).length;

    const completedWorks = works.filter(
        (w) => w.status?.toUpperCase() === 'CONCLUIDA'
    ).length;

    /* =========================
    AVALIAÇÃO COM EMOJIS
  ========================= */
    const rating = 4.9;
    const ratingEmoji = rating >= 4.8 ? '🔥😍' : rating >= 4.5 ? '😄⭐' : '🙂';

    /* =========================
    PRÓXIMOS PRAZOS
  ========================= */
    const upcomingJobs = useMemo(() => {
        const future = works.filter(
            (w) => w.dueDate && new Date(w.dueDate) >= new Date()
        );

        return future.slice(0, 3).map((w) => ({
            id: w.id,
            title: w.title,
            client: w.client || 'Cliente',
            deadline: 'Em breve',
            urgent: true,
        }));
    }, [works]);

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarfreela />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <div>
                    <h1 className="text-3xl font-bold">
                        Seja bem-vindo {session?.user?.name} 👋
                    </h1>
                    <p className="text-muted-foreground">
                        Aqui está o resumo da sua atividade na plataforma.
                    </p>
                </div>

                {/* ✅ STATS */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="flex justify-between flex-row">
                            <CardTitle className="text-sm">
                                Trabalhos Ativos
                            </CardTitle>
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold">
                                {activeWorks}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex justify-between flex-row">
                            <CardTitle className="text-sm">
                                Avaliação Média
                            </CardTitle>
                            <Star className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {rating} ⭐ {ratingEmoji}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex justify-between flex-row">
                            <CardTitle className="text-sm">
                                Trabalhos Concluídos
                            </CardTitle>
                            <CheckCircle className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold">
                                {completedWorks}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* ✅ GRID PRINCIPAL */}
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {/* ✅ PRÓXIMOS PRAZOS */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex gap-2 items-center">
                                <Calendar className="h-5 w-5" /> Próximos Prazos
                            </CardTitle>
                            <CardDescription>
                                Seus trabalhos com entrega mais próxima.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {upcomingJobs.length === 0 ? (
                                <div className="text-sm text-muted-foreground text-center py-6">
                                    Você não possui trabalhos futuros com data
                                    definida 📭
                                </div>
                            ) : (
                                upcomingJobs.map((job) => (
                                    <div
                                        key={job.id}
                                        className="flex justify-between py-3"
                                    >
                                        <div>
                                            <b>{job.title}</b>
                                            <p className="text-sm text-muted-foreground">
                                                {job.client}
                                            </p>
                                        </div>
                                        <span className="font-semibold text-destructive">
                                            {job.deadline}
                                        </span>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    {/* ✅ A FAZER - TAREFAS */}
                    <Card>
                        <CardHeader>
                            <CardTitle>A Fazer</CardTitle>
                            <CardDescription>
                                Suas tarefas pendentes.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {todos.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-center py-10">
                                    <Smile className="h-10 w-10 text-muted-foreground mb-3" />
                                    <p className="text-sm font-medium">
                                        Não existem tarefas cadastradas para
                                        você,
                                    </p>
                                    <p className="text-sm font-bold text-primary">
                                        {session?.user?.name} ✨
                                    </p>
                                </div>
                            ) : (
                                todos.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex gap-3 items-center"
                                    >
                                        <div className="h-4 w-4 rounded-sm border border-primary" />
                                        <p className="text-sm">{item.text}</p>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* ✅ ATIVIDADE RECENTE */}
                <Card>
                    <CardHeader>
                        <CardTitle>Atividade Recente</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {activities.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-10 text-center">
                                <Smile className="h-10 w-10 text-muted-foreground mb-4" />
                                <p className="text-sm text-muted-foreground">
                                    Nenhuma atividade recente ainda
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Assim que algo acontecer, você verá aqui 😉
                                </p>
                            </div>
                        ) : (
                            activities.map((activity) => (
                                <div
                                    key={activity.id}
                                    className="flex justify-between"
                                >
                                    <div className="flex gap-2 items-center">
                                        <activity.icon className="h-4 w-4 text-muted-foreground" />
                                        <p className="text-sm">
                                            {activity.text}
                                        </p>
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {activity.time}
                                    </span>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
