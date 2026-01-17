'use client';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Briefcase, Calendar, CheckCircle, Smile, Star, CheckSquare, Clock } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import Sidebarfreela from '../sidebarfreela/page';
import { toast } from 'react-toastify';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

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
    id: string;
    type: 'work_assigned' | 'work_status' | 'checklist_completed';
    text: string;
    workTitle?: string;
    clientName?: string;
    status?: string;
    checklistText?: string;
    createdAt: string;
};

type ChecklistItem = {
    id: number;
    text: string;
    completed: boolean;
    workId: number;
    workTitle: string;
    order: number;
};

function DashboardContent() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const [works, setWorks] = useState<Work[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [checklists, setChecklists] = useState<ChecklistItem[]>([]);
    const [loadingWorks, setLoadingWorks] = useState(true);
    const [loadingChecklists, setLoadingChecklists] = useState(true);

    /* =========================
    AUTENTICAÇÃO + LOAD
  ========================= */
    useEffect(() => {
        // Aguarda o status de carregamento terminar
        if (status === 'loading') return;
        
        // Se não houver sessão após o carregamento, aguarda um pouco mais
        // para dar tempo do cookie ser propagado após o login
        if (!session) {
            // Aguarda 2 segundos antes de redirecionar para dar tempo da sessão ser criada
            const timeoutId = setTimeout(async () => {
                // Tenta buscar a sessão diretamente antes de redirecionar
                try {
                    const sessionRes = await fetch('/api/auth/session', {
                        credentials: 'include',
                        cache: 'no-store',
                    });
                    
                    if (sessionRes.ok) {
                        const sessionData = await sessionRes.json();
                        // Se encontrou sessão, verifica o role
                        if (sessionData?.user) {
                            const role = sessionData.user.role;
                            const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : String(role).trim().toUpperCase();
                            
                            // Se não for PRESTADOR, redireciona para a página correta
                            if (normalizedRole === 'CLIENTE') {
                                console.log('⚠️ Usuário é CLIENTE, redirecionando para /eventtimeline');
                                window.location.replace('/eventtimeline');
                                return;
                            } else if (normalizedRole === 'ADMIN') {
                                console.log('⚠️ Usuário é ADMIN, redirecionando para /dashboard');
                                window.location.replace('/dashboard');
                                return;
                            }
                            // Se for PRESTADOR, pode continuar
                            return;
                        }
                    }
                } catch (error) {
                    console.warn('Erro ao verificar sessão:', error);
                }
                
                // Só redireciona se realmente não houver sessão após todas as tentativas
                router.push('/sigin');
            }, 2000);
            
            return () => clearTimeout(timeoutId);
        }
        
        // Verifica o role e redireciona IMEDIATAMENTE se não for PRESTADOR
        if (session?.user?.role) {
            const role = session.user.role;
            const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : String(role).trim().toUpperCase();
            
            // Se não for PRESTADOR, redireciona IMEDIATAMENTE para a página correta
            if (normalizedRole === 'CLIENTE') {
                console.log('⚠️ Usuário é CLIENTE, redirecionando IMEDIATAMENTE para /eventtimeline');
                if (typeof window !== 'undefined') {
                    window.location.replace('/eventtimeline');
                }
                return;
            } else if (normalizedRole === 'ADMIN') {
                console.log('⚠️ Usuário é ADMIN, redirecionando IMEDIATAMENTE para /dashboard');
                if (typeof window !== 'undefined') {
                    window.location.replace('/dashboard');
                }
                return;
            } else if (normalizedRole !== 'PRESTADOR') {
                console.warn('⚠️ Role não reconhecido:', role, 'Redirecionando para /eventtimeline');
                if (typeof window !== 'undefined') {
                    window.location.replace('/eventtimeline');
                }
                return;
            }
            
            // Se chegou aqui, é PRESTADOR - pode continuar
            console.log('✅ Usuário é PRESTADOR, permitindo acesso ao dashboard');
        }

        const load = async () => {
            // Só carrega dados se houver sessão e o usuário for PRESTADOR
            if (!session || !session.user) {
                setLoadingWorks(false);
                return;
            }
            
            try {
                const res = await fetch('/api/works/freela');
                if (!res.ok) {
                    if (res.status === 401) {
                        // Se não autenticado, aguarda e tenta novamente ou redireciona
                        console.warn('Não autenticado ao buscar trabalhos. Aguardando sessão...');
                        return;
                    }
                    throw new Error(`HTTP error! status: ${res.status}`);
                }
                const data = await res.json();
                setWorks(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error('Erro ao carregar trabalhos:', err);
            } finally {
                setLoadingWorks(false);
            }
        };

        const loadChecklists = async () => {
            // Só carrega dados se houver sessão e o usuário for PRESTADOR
            if (!session || !session.user) {
                setLoadingChecklists(false);
                return;
            }
            
            try {
                const res = await fetch('/api/freela/checklists');
                if (!res.ok) {
                    if (res.status === 401) {
                        // Se não autenticado, aguarda e tenta novamente ou redireciona
                        console.warn('Não autenticado ao buscar checklists. Aguardando sessão...');
                        return;
                    }
                }
                if (res.ok) {
                    const data = await res.json();
                    setChecklists(Array.isArray(data) ? data : []);
                }
            } catch (err) {
                console.error('Erro ao carregar checklists:', err);
            } finally {
                setLoadingChecklists(false);
            }
        };

        // Função para carregar atividades (definida dentro do useEffect para ter acesso ao session atual)
        const loadActivities = async () => {
            // Só carrega se houver sessão
            if (!session || !session.user) {
                return;
            }
            
            try {
                const res = await fetch('/api/freela/activities');
                if (res.ok) {
                    const data = await res.json();
                    setActivities(Array.isArray(data) ? data : []);
                } else if (res.status === 401) {
                    // Se não autenticado, apenas loga em desenvolvimento
                    if (process.env.NODE_ENV === 'development') {
                        console.warn('Não autenticado ao buscar atividades. Aguardando sessão...');
                    }
                }
            } catch (err) {
                console.error('Erro ao carregar atividades:', err);
            }
        };

        // Só carrega dados se houver sessão válida e o usuário for PRESTADOR
        if (session && session.user && session.user.role) {
            const role = session.user.role;
            const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : String(role).trim().toUpperCase();
            
            // Só carrega dados se for PRESTADOR
            if (normalizedRole === 'PRESTADOR') {
                load();
                loadChecklists();
                
                // Carregar atividades iniciais
                loadActivities();
                
                // Configurar atualização automática a cada 30 segundos
                const activitiesInterval = setInterval(() => {
                    loadActivities();
                }, 30000); // 30 segundos
                
                return () => {
                    clearInterval(activitiesInterval);
                };
            }
        }
    }, [status, session, router]);

    /* =========================
    ATUALIZAR CHECKLIST
  ========================= */
    const handleToggleChecklist = async (checklistId: number, completed: boolean) => {
        try {
            const res = await fetch(`/api/freela/checklists/${checklistId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ completed: !completed }),
            });

            if (!res.ok) {
                throw new Error('Erro ao atualizar checklist');
            }

            // Atualizar o estado local
            setChecklists((prev) =>
                prev.map((item) =>
                    item.id === checklistId
                        ? { ...item, completed: !completed }
                        : item
                )
            );

            if (!completed) {
                toast.success('Checklist marcada como concluída!');
            }
        } catch (err) {
            console.error('Erro ao atualizar checklist:', err);
            toast.error('Erro ao atualizar checklist');
        }
    };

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

    // Não renderiza até a sessão estar carregada
    if (status === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    // Se não tiver sessão E já não estiver mais em loading, aguarda um pouco antes de redirecionar
    // Isso evita redirecionar prematuramente quando a sessão está sendo criada
    if (!session && status !== 'loading') {
        // Mostra loading enquanto aguarda a verificação no useEffect ou redirecionamento
        // O useEffect vai lidar com o redirecionamento após verificar a sessão
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    // Garante que session e session.user existam antes de renderizar
    if (!session || !session.user) {
        // Se não houver sessão após todas as verificações, mostra loading
        // O useEffect vai redirecionar para /sigin se necessário
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarfreela />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <div>
                    <h1 className="text-3xl font-bold">
                        Seja bem-vindo {session.user.name || 'Usuário'} 👋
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

                    {/* ✅ A FAZER - CHECKLISTS */}
                    <Card>
                        <CardHeader>
                            <CardTitle>A Fazer</CardTitle>
                            <CardDescription>
                                Suas tarefas pendentes.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {loadingChecklists ? (
                                <div className="flex justify-center py-6">
                                    <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                                </div>
                            ) : checklists.length === 0 ? (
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
                                checklists.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex gap-3 items-start p-2 rounded-lg hover:bg-muted/50 transition-colors"
                                    >
                                        <Checkbox
                                            checked={item.completed}
                                            onCheckedChange={() =>
                                                handleToggleChecklist(
                                                    item.id,
                                                    item.completed
                                                )
                                            }
                                            className="mt-0.5"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p
                                                className={`text-sm ${
                                                    item.completed
                                                        ? 'line-through text-muted-foreground'
                                                        : ''
                                                }`}
                                            >
                                                {item.text}
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Trabalho: {item.workTitle}
                                            </p>
                                        </div>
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
                        <CardDescription>
                            Atualiza automaticamente a cada 30 segundos
                        </CardDescription>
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
                            activities.map((activity) => {
                                const getIcon = () => {
                                    switch (activity.type) {
                                        case 'work_assigned':
                                            return <Briefcase className="h-4 w-4 text-primary" />;
                                        case 'work_status':
                                            return <CheckCircle className="h-4 w-4 text-green-500" />;
                                        case 'checklist_completed':
                                            return <CheckSquare className="h-4 w-4 text-blue-500" />;
                                        default:
                                            return <Clock className="h-4 w-4 text-muted-foreground" />;
                                    }
                                };

                                const timeAgo = formatDistanceToNow(new Date(activity.createdAt), {
                                    addSuffix: true,
                                    locale: ptBR,
                                });

                                return (
                                    <div
                                        key={activity.id}
                                        className="flex gap-3 items-start p-3 rounded-lg hover:bg-muted/50 transition-colors"
                                    >
                                        <div className="mt-0.5">
                                            {getIcon()}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-foreground">
                                                {activity.text}
                                            </p>
                                            {activity.workTitle && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Trabalho: {activity.workTitle}
                                                </p>
                                            )}
                                        </div>
                                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                                            {timeAgo}
                                        </span>
                                    </div>
                                );
                            })
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

export default function FreelancerDashboardPage() {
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

    return <DashboardContent />;
}
