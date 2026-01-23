'use client';

import {
    Camera,
    FileText,
    Home,
    Info,
    LogOut,
    User,
    Users,
    Clock,
    Download,
    MessageSquare,
    Smartphone,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import Link from 'next/link';
import { NotificationLink } from './NotificationLink';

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
                    <h1 className="text-lg font-semibold text-foreground">
                        Momento Único
                    </h1>
                    <p className="text-xs text-muted-foreground">
                        Painel do Client
                    </p>
                </div>
            </div>

            <nav className="flex flex-col gap-3 text-sm flex-1">
                {/* <Link
                    href="/dashboardclient"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Home size={18} /> Dashboard
                </Link> */}

                {/* <Link
                    href="/servicosagendados"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Users size={18} /> Meus trabalhos
                </Link> */}

                <Link
                    href="/profileclient"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <User size={18} /> Perfil
                </Link>

                <Link
                    href="/eventtimeline"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Clock size={18} /> Linha do Tempo
                </Link>

                <Link
                    href="/arquivosfinais"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Download size={18} /> Arquivos Finais
                </Link>

                <Link
                    href="/solicitacoes"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <FileText size={18} /> Solicitações
                </Link>

                <NotificationLink />

                {/* <Link
                    href="/notafiscalclient"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <FileText size={18} /> Nota Fiscal
                </Link> */}

                <Link
                    href="/suporte"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Info size={18} /> Suporte
                </Link>

                <Link
                    href="/chat-interno"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <MessageSquare size={18} /> Chat Interno
                </Link>

                {/* <Link
                    href="/chat"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <MessageSquare size={18} /> Chat
                </Link> */}

                {/* <Link
                    href="/whatsapp-config"
                    className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap"
                >
                    <Smartphone size={18} /> Configurar
                </Link> */}
            </nav>

            <div className="mt-auto flex gap-3">
                {/* ✅ BOTÃO DE LOGOUT REAL VIA NEXTAUTH */}
                <button
                    onClick={handleLogout}
                    className="flex items-center justify-center bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors whitespace-nowrap text-sm w-full"
                >
                    <LogOut size={18} />
                </button>
            </div>
        </aside>
    );
}
