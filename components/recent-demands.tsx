import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { prisma } from '@/lib/prisma'; // Importa a instância do Prisma
import { Clock, MapPin } from 'lucide-react';

// Configuração para mapear o status do banco de dados para a visualização
const statusConfig = {
    pendente: {
        label: 'Pendente',
        className: 'bg-chart-5/10 text-chart-5 border-chart-5/20',
    },
    'em andamento': {
        label: 'Em Andamento',
        className: 'bg-primary/10 text-primary border-primary/20',
    },
    concluída: {
        label: 'Concluída',
        className: 'bg-chart-4/10 text-chart-4 border-chart-4/20',
    },
    // Adicione outros status conforme necessário no seu Work model
    baixa: {
        label: 'Baixa',
        className: 'bg-gray-200 text-gray-700 border-gray-300',
    },
} as const;

// Define a interface para o formato de demanda que o componente espera
interface Demand {
    id: number | string;
    title: string;
    freelancer: string;
    location: string;
    status: keyof typeof statusConfig;
    date: string;
}

// O componente agora é assíncrono para buscar dados do servidor
export async function RecentDemands() {
    // Função para buscar os trabalhos do banco de dados
    async function getRecentWorks() {
        try {
            // Busca os 5 trabalhos mais recentes (ordenados por ID descendente)
            const works = await prisma.work.findMany({
                include: {
                    freelancer: {
                        include: {
                            user: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                    },
                },
                orderBy: { id: 'desc' },
                take: 5,
            });

            // Mapeia os dados do Prisma para o formato do componente (Demand)
            const mappedDemands: Demand[] = works.map((work) => {
                // Tenta formatar a data (opcional, dependendo do campo 'dueDate')
                const formattedDate =
                    work.dueDate ||
                    new Date(work.createdAt).toLocaleDateString('pt-BR');

                // Busca o nome do freelancer através da relação
                const freelancerName =
                    work.freelancer?.user?.name || 'Não Atribuído';

                // Mapeia o status, garantindo que seja minúsculo para corresponder ao statusConfig
                // Fallback para 'baixa' se o status não for reconhecido (ex: usa o campo urgency/difficulty como fallback)
                const workStatus =
                    work.status?.toLowerCase() as keyof typeof statusConfig;
                const statusKey =
                    workStatus && statusConfig[workStatus]
                        ? workStatus
                        : 'baixa';

                // Usando 'client' e 'urgency' como placeholders para 'location'
                const locationDisplay = `${work.client} / Urgência: ${work.urgency}`;

                return {
                    id: work.id,
                    title: work.title,
                    freelancer: freelancerName,
                    location: locationDisplay,
                    status: statusKey,
                    date: formattedDate,
                };
            });

            return mappedDemands;
        } catch (error) {
            console.error('Erro ao buscar trabalhos recentes:', error);
            // Retorna um array vazio em caso de falha
            return [];
        }
    }

    const demands = await getRecentWorks();

    return (
        <Card className="border-border">
            <CardHeader>
                <CardTitle>Demandas Recentes</CardTitle>
                <CardDescription>
                    Últimas {demands.length} atualizações de trabalhos
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {demands.length === 0 ? (
                        <p className="text-center text-muted-foreground py-4">
                            Nenhuma demanda recente encontrada.
                        </p>
                    ) : (
                        demands.map((demand) => (
                            <div
                                key={demand.id}
                                className="flex items-start gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                            >
                                <div className="flex-1 space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="font-medium text-foreground">
                                                {demand.title}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                ID: {demand.id}
                                            </p>
                                        </div>
                                        <Badge
                                            variant="outline"
                                            // Garante que a chave do status exista em statusConfig, caso contrário usa 'baixa'
                                            className={
                                                statusConfig[demand.status]
                                                    .className
                                            }
                                        >
                                            {statusConfig[demand.status].label}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                            <MapPin className="h-3.5 w-3.5" />
                                            <span>{demand.location}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Clock className="h-3.5 w-3.5" />
                                            <span>{demand.date}</span>
                                        </div>
                                    </div>
                                    <p className="text-sm text-foreground">
                                        Responsavel:{' '}
                                        <span className="font-medium">
                                            {demand.freelancer}
                                        </span>
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
