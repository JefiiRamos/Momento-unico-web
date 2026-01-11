import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import Sidebar from '@/app/sidebar/page';
import { FreelancersList } from '@/components/freelancers-list';
import { RecentDemands } from '@/components/recent-demands';
import { StatsCards } from '@/components/stats-cards';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { AdminDashboardClient } from './dashboard-client';

export default async function DashboardPage() {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect('/sigin');
    }

    // Verificar se é admin
    if (session.user?.role !== 'ADMIN') {
        redirect('/sigin');
    }

    return (
        <div className="min-h-screen bg-background flex">
            <Sidebar />

            <div className="flex-1 flex flex-col">
                <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">
                            Dashboard Administrativo
                        </h1>
                        <p className="text-muted-foreground">
                            Visão geral da plataforma Momento Único
                        </p>
                    </div>

                    <AdminDashboardClient />

                    <div className="grid gap-8 lg:grid-cols-2">
                        <RecentDemands />
                    </div>

                    <FreelancersList />
                </main>
            </div>
        </div>
    );
}
