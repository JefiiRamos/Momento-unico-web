'use client';

import { useEffect, useState } from 'react';
import { StatsCards } from '@/components/stats-cards';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, PieChart, Pie, Cell, Legend } from 'recharts';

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

export function AdminDashboardClient() {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await fetch('/api/admin/stats');
                if (response.ok) {
                    const data = await response.json();
                    setStats(data);
                }
            } catch (error) {
                console.error('Erro ao buscar estatísticas:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    if (!stats) {
        return null;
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
        <div className="space-y-8">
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
                                            `${name}: ${(percent * 100).toFixed(0)}%`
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
        </div>
    );
}
