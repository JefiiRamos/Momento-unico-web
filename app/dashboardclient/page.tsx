'use client';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, Calendar, Users } from 'lucide-react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Sidebarclient from '../sidebarclient/page';

export default function ClientDashboardPage() {
    const { data: session, status } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            router.push('/sigin');
        }
    }, [status, session, router]);

    if (status === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center">
                Carregando sessão...
            </div>
        );
    }

    const clientName = 'Ana Clara';

    const nextEvent = {
        title: 'Ensaio de Família',
        photographer: 'Ana Paula Fotografia',
        date: '20 de Agosto de 2024',
        location: 'Parque Ibirapuera, São Paulo',
    };

    const recentMoments = [
        {
            id: 'moment-001',
            title: 'Aniversário do João',
            date: '10/07/2024',
            coverImage:
                'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?q=80&w=2070&auto=format&fit=crop',
        },
        {
            id: 'moment-002',
            title: 'Casamento na Praia',
            date: '15/05/2024',
            coverImage:
                'https://images.unsplash.com/photo-1519741497674-6114d186b25c?q=80&w=2070&auto=format&fit=crop',
        },
        {
            id: 'moment-003',
            title: 'Ensaio Gestante',
            date: '02/03/2024',
            coverImage:
                'https://images.unsplash.com/photo-1599601797933-59ca33b32ff5?q=80&w=1964&auto=format&fit=crop',
        },
    ];

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarclient />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <div className="space-y-2">
                    <h1 className="text-3xl font-bold text-foreground">
                        Seja bem-vinda, {session?.user?.name}!
                    </h1>
                    <p className="text-muted-foreground">
                        Pronta para criar ou reviver momentos inesquecíveis?
                    </p>
                </div>

                <div className="grid gap-8">
                    {/* Next Event Section */}
                    <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-primary">
                                <Calendar className="h-6 w-6" />
                                Seu Próximo Evento
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <h3 className="text-2xl font-semibold">
                                {nextEvent.title}
                            </h3>
                            <p className="text-muted-foreground">
                                com{' '}
                                <span className="font-medium text-foreground">
                                    {nextEvent.photographer}
                                </span>
                            </p>
                            <p className="text-muted-foreground">
                                Data:{' '}
                                <span className="font-medium text-foreground">
                                    {nextEvent.date}
                                </span>
                            </p>
                            <p className="text-muted-foreground">
                                Local:{' '}
                                <span className="font-medium text-foreground">
                                    {nextEvent.location}
                                </span>
                            </p>
                        </CardContent>
                    </Card>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <Link href="/servicosagendados">
                            <Card className="h-full text-center p-4 hover:bg-accent hover:border-primary/20 transition-colors">
                                <Users className="h-8 w-8 mx-auto mb-2 text-primary" />
                                <p className="font-semibold text-sm">
                                    Meus Serviços
                                </p>
                            </Card>
                        </Link>
                        <Link href="/eventsclient">
                            <Card className="h-full text-center p-4 hover:bg-accent hover:border-primary/20 transition-colors">
                                <Bell className="h-8 w-8 mx-auto mb-2 text-primary" />
                                <p className="font-semibold text-sm">
                                    Notificações
                                </p>
                            </Card>
                        </Link>
                        <Link href="/profileclient">
                            <Card className="h-full text-center p-4 hover:bg-accent hover:border-primary/20 transition-colors">
                                <Avatar className="h-8 w-8 mx-auto mb-2">
                                    <AvatarFallback>AC</AvatarFallback>
                                </Avatar>
                                <p className="font-semibold text-sm">
                                    Meu Perfil
                                </p>
                            </Card>
                        </Link>
                    </div>

                    {/* Recent Moments Gallery */}
                    <div>
                        <h2 className="text-2xl font-bold mb-4">
                            Momentos Recentes
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {recentMoments.map((moment) => (
                                <Link href="#" key={moment.id}>
                                    <Card className="overflow-hidden group">
                                        <div className="relative aspect-video">
                                            <Image
                                                src={moment.coverImage}
                                                alt={moment.title}
                                                layout="fill"
                                                objectFit="cover"
                                                className="group-hover:scale-105 transition-transform duration-300"
                                            />
                                        </div>
                                        <div className="p-4">
                                            <h4 className="font-semibold">
                                                {moment.title}
                                            </h4>
                                            <p className="text-sm text-muted-foreground">
                                                {moment.date}
                                            </p>
                                        </div>
                                    </Card>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
