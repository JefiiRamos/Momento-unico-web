'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { StatsCards } from '@/components/stats-cards';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, PieChart, Pie, Cell, Legend } from 'recharts';
import Sidebar from '@/app/sidebar/page';

type AdminStats = {
    totalPhotographers: number;
    totalWorks: number;
    completedWorksThisMonth: number;
    totalClients: number;
    pendingPayments: number;
    pendingInvoices: number;
    worksByStatus: {
        ABERTA: number;
        EM_ANDAMENTO: number;
        CONCLUIDA: number;
        PENDENTE: number;
    };
};

const COLORS = ['#BEA9DC', '#A689CC', '#8E6AB8', '#7B5AA6'];

// Componente interno que usa useSession
function DashboardContent() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [isRedirecting, setIsRedirecting] = useState(false);

    // Verifica o role do usuário e redireciona IMEDIATAMENTE se não for ADMIN
    useEffect(() => {
        if (status === 'loading') return;
        
        // Se não estiver autenticado, redireciona para login
        if (status === 'unauthenticated' || !session) {
            console.log('⚠️ Usuário não autenticado, redirecionando para /sigin');
            setIsRedirecting(true);
            // Usa window.location para garantir redirecionamento imediato
            if (typeof window !== 'undefined') {
                window.location.href = '/sigin';
            }
            return;
        }
        
        // Verifica o role e redireciona IMEDIATAMENTE se não for ADMIN
        if (session?.user?.role) {
            const role = session.user.role;
            const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : String(role).trim().toUpperCase();
            
            // Se não for ADMIN, redireciona IMEDIATAMENTE para a página correta usando window.location
            if (normalizedRole === 'PRESTADOR') {
                console.log('⚠️ Usuário é PRESTADOR, redirecionando IMEDIATAMENTE para /dashboardfreela');
                setIsRedirecting(true);
                if (typeof window !== 'undefined') {
                    window.location.href = '/dashboardfreela';
                }
                return;
            } else if (normalizedRole === 'CLIENTE') {
                console.log('⚠️ Usuário é CLIENTE, redirecionando IMEDIATAMENTE para /eventtimeline');
                setIsRedirecting(true);
                if (typeof window !== 'undefined') {
                    window.location.href = '/eventtimeline';
                }
                return;
            } else if (normalizedRole !== 'ADMIN') {
                console.warn('⚠️ Role não reconhecido:', role, 'Redirecionando para /eventtimeline');
                setIsRedirecting(true);
                if (typeof window !== 'undefined') {
                    window.location.href = '/eventtimeline';
                }
                return;
            }
            
            // Se chegou aqui, é ADMIN - pode continuar
            console.log('✅ Usuário é ADMIN, permitindo acesso ao dashboard');
        }
    }, [session, status]);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await fetch('/api/admin/stats');
                if (response.ok) {
                    const data = await response.json();
                    setStats(data);
                } else if (response.status === 403) {
                    // Usuário não tem permissão de ADMIN
                    console.warn('Acesso negado: usuário não é administrador');
                    setStats(null);
                } else {
                    console.error('Erro ao buscar estatísticas:', response.status, response.statusText);
                    setStats(null);
                }
            } catch (error) {
                console.error('Erro ao buscar estatísticas:', error);
                setStats(null);
            } finally {
                setLoading(false);
            }
        };

        // Só busca stats se o usuário for ADMIN
        if (status === 'authenticated' && session?.user?.role) {
            const role = session.user.role;
            const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : String(role).trim().toUpperCase();
            if (normalizedRole === 'ADMIN') {
                fetchStats();
            } else {
                setLoading(false);
            }
        } else if (status === 'unauthenticated') {
            router.replace('/sigin');
        }
    }, [session, status, router]);

    // Se estiver redirecionando, mostra loading
    if (isRedirecting || status === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    // Se não for ADMIN, não renderiza nada (já está redirecionando)
    if (session?.user?.role) {
        const role = session.user.role;
        const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : String(role).trim().toUpperCase();
        if (normalizedRole !== 'ADMIN') {
            return (
                <div className="min-h-screen flex items-center justify-center bg-background">
                    <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                </div>
            );
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex">
                <Sidebar />
                <div className="flex-1 flex flex-col">
                    <main className="flex-1 container mx-auto px-4 py-8">
                        <div className="flex justify-center py-12">
                            <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    if (!stats) {
        return (
            <div className="min-h-screen bg-background flex">
                <Sidebar />
                <div className="flex-1 flex flex-col">
                    <main className="flex-1 container mx-auto px-4 py-8">
                        <div className="flex flex-col items-center justify-center py-12 space-y-4">
                            <Card className="max-w-md">
                                <CardHeader>
                                    <CardTitle>Acesso Negado</CardTitle>
                                    <CardDescription>
                                        Você não tem permissão para acessar esta página.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">
                                        Esta página é restrita para administradores. Se você acredita que deveria ter acesso, entre em contato com o suporte.
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    const pieData = [
        { name: 'Aberta', value: stats.worksByStatus.ABERTA },
        { name: 'Em Andamento', value: stats.worksByStatus.EM_ANDAMENTO },
        { name: 'Concluída', value: stats.worksByStatus.CONCLUIDA },
        { name: 'Pendente', value: stats.worksByStatus.PENDENTE },
    ];

    const barData = [
        { status: 'Aberta', quantidade: stats.worksByStatus.ABERTA, color: '#8E6AB8' },
        { status: 'Em Andamento', quantidade: stats.worksByStatus.EM_ANDAMENTO, color: '#667eea' },
        { status: 'Concluída', quantidade: stats.worksByStatus.CONCLUIDA, color: '#10b981' },
        { status: 'Pendente', quantidade: stats.worksByStatus.PENDENTE, color: '#f59e0b' },
    ];

    return (
        <div className="min-h-screen bg-background flex">
            <Sidebar />
            <div className="flex-1 flex flex-col">
                <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                    <StatsCards
                        totalDemands={stats.totalWorks}
                        totalFreelancers={stats.totalPhotographers}
                        pendingPaymentsCount={stats.pendingPayments}
                        completedWorksCount={stats.completedWorksThisMonth}
                    />

                    <div className="grid gap-8 lg:grid-cols-2">
                <Card className="border-border shadow-lg">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-xl font-semibold">Distribuição de Trabalhos por Status</CardTitle>
                        <CardDescription className="text-sm">
                            Visualização dos trabalhos por status atual
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <ChartContainer
                            config={{
                                quantidade: {
                                    label: 'Quantidade',
                                    color: 'hsl(var(--primary))',
                                },
                            }}
                            className="h-[320px] w-full min-w-0 min-h-[320px]"
                        >
                            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={320}>
                                <BarChart 
                                    data={barData}
                                    margin={{ top: 20, right: 10, left: 0, bottom: 10 }}
                                    barCategoryGap="20%"
                                >
                                    <defs>
                                        <linearGradient id="gradientAberta" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#A689CC" stopOpacity={0.9} />
                                            <stop offset="100%" stopColor="#8E6AB8" stopOpacity={0.8} />
                                        </linearGradient>
                                        <linearGradient id="gradientAndamento" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#764ba2" stopOpacity={0.9} />
                                            <stop offset="100%" stopColor="#667eea" stopOpacity={0.8} />
                                        </linearGradient>
                                        <linearGradient id="gradientConcluida" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#34d399" stopOpacity={0.9} />
                                            <stop offset="100%" stopColor="#10b981" stopOpacity={0.8} />
                                        </linearGradient>
                                        <linearGradient id="gradientPendente" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.9} />
                                            <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.8} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis
                                        dataKey="status"
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={12}
                                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontWeight: 500 }}
                                        angle={-15}
                                        textAnchor="end"
                                        height={60}
                                    />
                                    <YAxis
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={10}
                                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                                        width={40}
                                    />
                                    <ChartTooltip 
                                        content={<ChartTooltipContent 
                                            className="rounded-lg border bg-background shadow-lg"
                                        />} 
                                        cursor={{ fill: 'rgba(0, 0, 0, 0.05)', radius: 8 }}
                                    />
                                    <Bar
                                        dataKey="quantidade"
                                        radius={[12, 12, 0, 0]}
                                        animationDuration={800}
                                        animationBegin={0}
                                    >
                                        {barData.map((entry, index) => {
                                            const gradientId = 
                                                entry.status === 'Aberta' ? 'gradientAberta' :
                                                entry.status === 'Em Andamento' ? 'gradientAndamento' :
                                                entry.status === 'Concluída' ? 'gradientConcluida' :
                                                'gradientPendente';
                                            return (
                                                <Cell 
                                                    key={`cell-${index}`} 
                                                    fill={`url(#${gradientId})`}
                                                />
                                            );
                                        })}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartContainer>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Status dos Trabalhos</CardTitle>
                        <CardDescription>
                            Proporção de trabalhos por status
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer
                            config={{
                                quantidade: {
                                    label: 'Quantidade',
                                },
                            }}
                            className="h-[300px] min-w-0 min-h-[300px]"
                        >
                            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        label={({ name, percent }) =>
                                            `${name}: ${(percent ?? 0 * 100).toFixed(0)}%`
                                        }
                                        outerRadius={100}
                                        fill="#8884d8"
                                        dataKey="value"
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell
                                                key={`cell-${index}`}
                                                fill={COLORS[index % COLORS.length]}
                                            />
                                        ))}
                                    </Pie>
                                    <ChartTooltip content={<ChartTooltipContent />} />
                                </PieChart>
                            </ResponsiveContainer>
                        </ChartContainer>
                    </CardContent>
                </Card>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Total de Clientes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats.totalClients}</div>
                        <p className="text-sm text-muted-foreground">
                            Clientes cadastrados
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Notas Fiscais Pendentes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats.pendingInvoices}</div>
                        <p className="text-sm text-muted-foreground">
                            Aguardando aprovação
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Trabalhos Totais</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats.totalWorks}</div>
                        <p className="text-sm text-muted-foreground">
                            Todos os trabalhos
                        </p>
                    </CardContent>
                </Card>
                    </div>
                </main>
            </div>
        </div>
    );
}

// Wrapper para garantir que o componente só seja montado no cliente
export default function DashboardPage() {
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
