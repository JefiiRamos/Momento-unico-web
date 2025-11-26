'use client';

import {
    Bell,
    Camera,
    FileText,
    Home,
    Info,
    LogOut,
    User,
    Users,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import Link from 'next/link';

export default function Sidebarclient() {
    const handleLogout = async () => {
        await signOut({
            callbackUrl: '/sigin', // ✅ redireciona após logout
        });
    };

    return (
        <aside className="w-64 h-screen bg-card border-r border-border p-6 flex flex-col gap-6 shadow-lg sticky top-0 rounded-r-xl">
            <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                    <Camera className="h-6 w-6 text-primary-foreground" />
                </div>
                <div>
                    <h1 className="text-xl font-semibold text-foreground">
                        Momento Único
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Painel Client
                    </p>
                </div>
            </div>

            <nav className="flex flex-col gap-3 text-sm flex-1">
                <Link
                    href="/dashboardclient"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Home size={18} /> Dashboard
                </Link>

                <Link
                    href="/servicosagendados"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Users size={18} /> Serviços Agendados
                </Link>

                <Link
                    href="/notificationsclient"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Bell size={18} /> Notificações
                </Link>

                <Link
                    href="/notafiscalclient"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <FileText size={18} /> Nota Fiscal
                </Link>
            </nav>

            <Link
                href="/suporte"
                className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
            >
                <Info size={18} /> Suporte
            </Link>

            <div className="mt-auto flex gap-3">
                <Link
                    href="/profileclient"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap text-sm flex-1"
                >
                    <User size={18} /> Perfil
                </Link>

                {/* ✅ BOTÃO DE LOGOUT REAL VIA NEXTAUTH */}
                <button
                    onClick={handleLogout}
                    className="flex items-center justify-center bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors whitespace-nowrap text-sm"
                >
                    <LogOut size={18} />
                </button>
            </div>
        </aside>
    );
}
