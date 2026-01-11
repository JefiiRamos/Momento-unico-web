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
        { status: 'Aberta', quantidade: stats.worksByStatus.ABERTA },
        { status: 'Em Andamento', quantidade: stats.worksByStatus.EM_ANDAMENTO },
        { status: 'Concluída', quantidade: stats.worksByStatus.CONCLUIDA },
        { status: 'Pendente', quantidade: stats.worksByStatus.PENDENTE },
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
                <Card>
                    <CardHeader>
                        <CardTitle>Distribuição de Trabalhos por Status</CardTitle>
                        <CardDescription>
                            Visualização dos trabalhos por status atual
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer
                            config={{
                                quantidade: {
                                    label: 'Quantidade',
                                    color: 'hsl(var(--primary))',
                                },
                            }}
                            className="h-[300px]"
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={barData}>
                                    <XAxis
                                        dataKey="status"
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={8}
                                    />
                                    <YAxis
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={8}
                                    />
                                    <ChartTooltip content={<ChartTooltipContent />} />
                                    <Bar
                                        dataKey="quantidade"
                                        fill="hsl(var(--primary))"
                                        radius={[8, 8, 0, 0]}
                                    />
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
                            className="h-[300px]"
                        >
                            <ResponsiveContainer width="100%" height="100%">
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
