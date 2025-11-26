import { Card, CardContent } from '@/components/ui/card';
import { Camera, CheckCircle, DollarSign, Users } from 'lucide-react';

interface StatsCardsProps {
    totalDemands?: number;
    totalFreelancers?: number;
    pendingPaymentsCount?: number;
    completedWorksCount?: number;
}

export function StatsCards({
    totalDemands = 0,
    totalFreelancers = 0,
    pendingPaymentsCount = 0,
    completedWorksCount = 0,
}: StatsCardsProps) {
    const stats = [
        {
            title: 'Total de Demandas',
            value: totalDemands.toString(),
            change: '',
            icon: Camera,
            color: 'text-primary',
            bgColor: 'bg-primary/10',
        },
        {
            title: 'Freelancers Ativos',

            value: totalFreelancers.toString(),
            change: '',
            icon: Users,
            color: 'text-accent',
            bgColor: 'bg-accent/10',
        },
        {
            title: 'Pagamentos Pendentes',
            value: pendingPaymentsCount.toString(),
            change: 'em análise',
            icon: DollarSign,
            color: 'text-chart-3',
            bgColor: 'bg-chart-3/10',
        },
        {
            title: 'Concluídas Este Mês',
            value: completedWorksCount.toString(),
            change: '',
            icon: CheckCircle,
            color: 'text-chart-4',
            bgColor: 'bg-chart-4/10',
        },
    ];

    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
                <Card key={stat.title} className="border-border">
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">
                                    {stat.title}
                                </p>
                                <div className="flex items-baseline gap-2">
                                    <h3 className="text-3xl font-bold text-foreground">
                                        {stat.value}
                                    </h3>
                                    <span className="text-sm text-muted-foreground">
                                        {stat.change}
                                    </span>
                                </div>
                            </div>
                            <div className={`${stat.bgColor} rounded-lg p-3`}>
                                <stat.icon
                                    className={`h-5 w-5 ${stat.color}`}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
