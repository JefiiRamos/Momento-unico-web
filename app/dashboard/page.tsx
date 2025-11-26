import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import Sidebar from '@/app/sidebar/page';
import { FreelancersList } from '@/components/freelancers-list';
import { RecentDemands } from '@/components/recent-demands';
import { StatsCards } from '@/components/stats-cards';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
    const session = await getServerSession(authOptions);

    console.log(session);

    if (!session) {
        redirect('/sigin');
    }

    return (
        <div className="min-h-screen bg-background flex">
            <Sidebar />

            <div className="flex-1 flex flex-col">
                <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                    <h1 className="text-3xl font-bold text-foreground text-center">
                        Dashboard
                    </h1>

                    <StatsCards />

                    <div className="grid gap-8 lg:grid-cols-2">
                        {/* <DemandsChart /> */}
                        <RecentDemands />
                    </div>

                    <FreelancersList />
                </main>
            </div>
        </div>
    );
}
