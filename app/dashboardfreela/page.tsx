'use client';
<<<<<<< HEAD
import { Button } from '@/components/ui/button';
=======

>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
<<<<<<< HEAD
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
    Award,
    Briefcase,
    Calendar,
    CheckCircle,
    DollarSign,
    Edit2,
    Plus,
    Star,
    Trash2,
    User,
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import Sidebarfreela from '../sidebarfreela/page';

type TodoItem = { id: number; text: string; completed: boolean };
type FreelancerStats = {
    openJobs: number;
    completedJobs: number;
=======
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
>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1
};

export default function FreelancerDashboardPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [stats, setStats] = useState<FreelancerStats | null>(null);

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

<<<<<<< HEAD
        if (status === 'unauthenticated' || !session) {
            router.push('/signin');
            return;
        }

        if (status === 'authenticated') {
            const fetchStats = async () => {
                try {
                    const response = await fetch('/api/freelancer/stats', {
                        method: "GET",
                        cache: "no-store",
                    });

                    if (!response.ok) {
                        throw new Error('Falha ao buscar estatísticas');
                    }

                    const data = await response.json();
                    setStats(data);
                } catch (error) {
                    console.error(error);
                    toast.error('Não foi possível carregar suas estatísticas.');
                }
            };

            fetchStats();
        }
=======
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
>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1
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
<<<<<<< HEAD
        },
        {
            id: 2,
            title: 'Fotos para E-commerce',
            deadline: 'Em 5 dias',
            client: 'Loja VesteBem',
            urgent: false,
        },
        {
            id: 3,
            title: 'Retratos Corporativos',
            deadline: 'Em 1 semana',
            client: 'Startup Connect',
            urgent: false,
        },
    ];

    const [todoItems, setTodoItems] = useState<TodoItem[]>([
        {
            id: 1,
            text: 'Enviar seleção de fotos do Casamento de Ana e Bruno',
            completed: false,
        },
        {
            id: 2,
            text: 'Confirmar horário do ensaio com a família Silva',
            completed: true,
        },
        {
            id: 3,
            text: 'Fazer backup das fotos do evento de lançamento',
            completed: false,
        },
    ]);
    const [newTodo, setNewTodo] = useState('');
    const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);

    const handleAddTodo = () => {
        if (newTodo.trim()) {
            setTodoItems([
                ...todoItems,
                {
                    id: Date.now(),
                    text: newTodo.trim(),
                    completed: false,
                },
            ]);
            setNewTodo('');
        }
    };

    const handleToggleTodo = (id: number) => {
        setTodoItems(
            todoItems.map((item) =>
                item.id === id ? { ...item, completed: !item.completed } : item,
            ),
        );
    };

    const handleDeleteTodo = (id: number) => {
        setTodoItems(todoItems.filter((item) => item.id !== id));
    };

    const handleUpdateTodo = () => {
        if (editingTodo && editingTodo.text.trim()) {
            setTodoItems(
                todoItems.map((item) => (item.id === editingTodo.id ? editingTodo : item)),
            );
            setEditingTodo(null);
        }
    };

    const recentActivities = [
        {
            id: 1,
            icon: Award,
            text: "Sua proposta para 'Casamento na Praia' foi aceita!",
            time: '2 horas atrás',
        },
        {
            id: 2,
            icon: DollarSign,
            text: 'Pagamento de R$ 1.200,00 recebido.',
            time: 'Ontem',
        },
        {
            id: 3,
            icon: User,
            text: "Novo cliente 'Fernanda Lima' visualizou seu perfil.",
            time: '3 dias atrás',
        },
    ];
=======
        }));
    }, [works]);
>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1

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

<<<<<<< HEAD
                {/* Stats Section */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Trabalhos em Aberto
=======
                {/* ✅ STATS */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="flex justify-between flex-row">
                            <CardTitle className="text-sm">
                                Trabalhos Ativos
>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1
                            </CardTitle>
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
<<<<<<< HEAD
                            <div className="text-2xl font-bold">
                                {stats ? stats.openJobs : '...'}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Projetos ativos no momento.
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
=======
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
>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1
                                Trabalhos Concluídos
                            </CardTitle>
                            <CheckCircle className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
<<<<<<< HEAD
                            <div className="text-2xl font-bold">
                                {stats ? stats.completedJobs : '...'}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Total de projetos na plataforma.
                            </p>
=======
                            <div className="text-3xl font-bold">
                                {completedWorks}
                            </div>
>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1
                        </CardContent>
                    </Card>
                </div>

<<<<<<< HEAD
                {/* Upcoming + To-do */}
=======
                {/* ✅ GRID PRINCIPAL */}
>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1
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
<<<<<<< HEAD
                        <CardContent className="flex flex-col gap-4">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Adicionar nova tarefa..."
                                    value={newTodo}
                                    onChange={(e) => setNewTodo(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTodo()}
                                />
                                <Button onClick={handleAddTodo} size="icon">
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>

                            {todoItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center gap-3 group"
                                >
                                    <Checkbox
                                        id={`todo-${item.id}`}
                                        checked={item.completed}
                                        onCheckedChange={() => handleToggleTodo(item.id)}
                                    />
                                    {editingTodo?.id === item.id ? (
                                        <Input
                                            value={editingTodo.text}
                                            onChange={(e) =>
                                                setEditingTodo({ ...editingTodo, text: e.target.value })
                                            }
                                            onBlur={handleUpdateTodo}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleUpdateTodo();
                                                if (e.key === 'Escape') setEditingTodo(null);
                                            }}
                                            autoFocus
                                            className="h-8 flex-1"
                                        />
                                    ) : (
                                        <label
                                            htmlFor={`todo-${item.id}`}
                                            className={`flex-1 text-sm cursor-pointer ${
                                                item.completed
                                                    ? 'line-through text-muted-foreground'
                                                    : 'text-foreground'
                                            }`}
                                        >
                                            {item.text}
                                        </label>
                                    )}
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={() => setEditingTodo(item)}
                                            disabled={!!editingTodo}
                                        >
                                            <Edit2 className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon-sm"
                                            className="text-destructive hover:text-destructive"
                                            onClick={() => handleDeleteTodo(item.id)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
=======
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
>>>>>>> 04f80a2a937cc9e0ec0529ebdd775b1f722500c1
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
