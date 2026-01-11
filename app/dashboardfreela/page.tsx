'use client';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
};

export default function FreelancerDashboardPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [stats, setStats] = useState<FreelancerStats | null>(null);

    useEffect(() => {
        if (status === 'loading') return;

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
    }, [status, session, router]);

    const upcomingJobs = [
        {
            id: 1,
            title: 'Ensaio Gestante - Mariana',
            deadline: 'Em 2 dias',
            client: 'Mariana Costa',
            urgent: true,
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

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarfreela />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">
                        Seja bem-vindo {session?.user?.name}
                    </h1>
                    <p className="text-muted-foreground">
                        Aqui está um resumo da sua atividade na plataforma.
                    </p>
                </div>

                {/* Stats Section */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Trabalhos em Aberto
                            </CardTitle>
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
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
                                Trabalhos Concluídos
                            </CardTitle>
                            <CheckCircle className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats ? stats.completedJobs : '...'}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Total de projetos na plataforma.
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Upcoming + To-do */}
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {/* Upcoming Deadlines */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Calendar className="h-5 w-5" /> Próximos Prazos
                            </CardTitle>
                            <CardDescription>
                                Seus trabalhos com entrega mais próxima.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {upcomingJobs.map((job) => (
                                <div
                                    key={job.id}
                                    className="flex items-center justify-between"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {job.title}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {job.client}
                                        </p>
                                    </div>
                                    <div
                                        className={`text-sm font-semibold ${
                                            job.urgent
                                                ? 'text-destructive'
                                                : 'text-muted-foreground'
                                        }`}
                                    >
                                        {job.deadline}
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    {/* To-Do List */}
                    <Card>
                        <CardHeader>
                            <CardTitle>A Fazer</CardTitle>
                            <CardDescription>
                                Suas tarefas pendentes.
                            </CardDescription>
                        </CardHeader>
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
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* Recent Activity */}
                <Card>
                    <CardHeader>
                        <CardTitle>Atividade Recente</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {recentActivities.map((activity) => (
                            <div
                                key={activity.id}
                                className="flex items-center justify-between"
                            >
                                <div className="flex items-center gap-3">
                                    <activity.icon className="h-4 w-4 text-muted-foreground" />
                                    <p className="text-sm">{activity.text}</p>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {activity.time}
                                </p>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
