'use client';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Award,
    Briefcase,
    Calendar,
    CheckCircle,
    DollarSign,
    Star,
    User,
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Sidebarfreela from '../sidebarfreela/page';

export default function FreelancerDashboardPage() {
    const { data: session, status } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            router.push('/sigin');
        }
    }, [status, session, router]);
    const stats = [
        {
            title: 'Trabalhos Ativos',
            value: '3',
            icon: Briefcase,
            description: '1 novo trabalho esta semana',
        },
        {
            title: 'Avaliação Média',
            value: '4.9',
            icon: Star,
            description: 'Baseado nas últimas avaliações',
        },
        {
            title: 'Trabalhos Concluídos',
            value: '24',
            icon: CheckCircle,
            description: 'Total de projetos na plataforma',
        },
    ];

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

    const todoItems = [
        { id: 1, text: 'Enviar seleção de fotos do Casamento de Ana e Bruno' },
        { id: 2, text: 'Confirmar horário do ensaio com a família Silva' },
        { id: 3, text: 'Fazer backup das fotos do evento de lançamento' },
    ];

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
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {stats.map((stat, index) => (
                        <Card key={index}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {stat.title}
                                </CardTitle>
                                <stat.icon className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {stat.value}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {stat.description}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>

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
                        <CardContent className="space-y-3">
                            {todoItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-start gap-3"
                                >
                                    <div className="mt-1 h-4 w-4 rounded-sm border border-primary" />
                                    <p className="text-sm text-foreground">
                                        {item.text}
                                    </p>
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
