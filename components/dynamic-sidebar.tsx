'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import Sidebar from '@/app/sidebar/page';
import Sidebarfreela from '@/app/sidebarfreela/page';
import Sidebarclient from '@/app/sidebarclient/page';

export default function DynamicSidebar() {
    const { data: session, status } = useSession();
    const [userRole, setUserRole] = useState<string | null>(null);

    useEffect(() => {
        if (status === 'authenticated' && session?.user) {
            // Tentar usar role da sessão primeiro
            if (session.user.role) {
                setUserRole(session.user.role as string);
                return;
            }

            // Se não tiver na sessão, buscar do servidor
            fetch('/api/user/role')
                .then((res) => res.json())
                .then((data) => {
                    if (data.role) {
                        setUserRole(data.role);
                    }
                })
                .catch(() => {
                    // Fallback: tentar inferir do email ou usar padrão
                    setUserRole('CLIENTE');
                });
        }
    }, [session, status]);

    if (status === 'loading' || !userRole) {
        return (
            <aside className="w-64 h-screen bg-card border-r border-border p-6 flex flex-col gap-6 shadow-lg sticky top-0 rounded-r-xl">
                <div className="flex items-center gap-3 mb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                        <div className="h-6 w-6 animate-pulse bg-primary-foreground/20 rounded" />
                    </div>
                    <div>
                        <div className="h-4 w-32 bg-muted animate-pulse rounded mb-2" />
                        <div className="h-3 w-24 bg-muted animate-pulse rounded" />
                    </div>
                </div>
            </aside>
        );
    }

    // Renderizar sidebar baseado no role
    if (userRole === 'ADMIN') {
        return <Sidebar />;
    } else if (userRole === 'PRESTADOR' || userRole === 'FREELANCER') {
        return <Sidebarfreela />;
    } else {
        return <Sidebarclient />;
    }
}
