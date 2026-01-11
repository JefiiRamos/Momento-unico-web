import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import Sidebar from '@/app/sidebar/page';
import { FreelancersList } from '@/components/freelancers-list';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';

export default async function FreelancersPage() {
    const session = await getServerSession(authOptions);

    if (!session || session.user?.role !== 'ADMIN') {
        redirect('/sigin');
    }

    return (
        <div className="min-h-screen bg-background flex">
            <Sidebar />
            
            <div className="flex-1 flex flex-col">
                <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                    <FreelancersList />
                </main>
            </div>
        </div>
    );
}
