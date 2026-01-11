'use client';

import { SessionProvider } from 'next-auth/react';
import { NotificationProvider } from '@/components/notification-provider';

export default function Providers({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            {children}
            <NotificationProvider />
        </SessionProvider>
    );
}
