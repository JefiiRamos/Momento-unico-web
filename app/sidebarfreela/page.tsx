'use client';

import { Home, DollarSign, Users, ClipboardList, Calendar, Camera, Bell, User, LogOut, FileText, MessageSquare, Smartphone } from "lucide-react";
import Link from "next/link";
import { signOut, useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';

function SidebarfreelaContent() {
  const { data: session } = useSession();

  const handleLogout = async () => {
    await signOut({
      callbackUrl: '/sigin',
    });
  };

  return (
    <aside className="w-64 h-screen bg-card border-r border-border p-6 flex flex-col gap-6 shadow-lg sticky top-0 rounded-r-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Camera className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground">Momento Único</h1>
          <p className="text-xs text-muted-foreground">Painel Freelancer</p>
        </div>
      </div>

      <nav className="flex flex-col gap-3 text-sm flex-1">
        <Link href="/dashboardfreela" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Home size={18} /> Dashboard
        </Link>

        <Link href="/worksfreela" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Users size={18} /> Trabalhos
        </Link>

        <Link href="/agendasfreela" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Calendar size={18} /> Agenda
        </Link>

        {/* <Link href="/notificationsfreela" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Bell size={18} /> Notificações
        </Link> */}

        <Link href="/notafiscalfreela" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <FileText size={18} /> Nota Fiscal
        </Link>

        <Link href="/chat" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <MessageSquare size={18} /> Chat WhatsApp
        </Link>

        <Link href="/chat-interno" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <MessageSquare size={18} /> Chat Interno
        </Link>

        <Link href="/whatsapp-config" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Smartphone size={18} /> Configurar
        </Link>
      </nav>

      <div className="mt-auto flex gap-3">
        <Link href="profilefreela" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap text-sm flex-1">
          <User size={18} /> Perfil
        </Link>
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

export default function Sidebarfreela() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Não renderiza até estar montado no cliente
  if (!mounted) {
    return (
      <aside className="w-64 h-screen bg-card border-r border-border p-6 flex flex-col gap-6 shadow-lg sticky top-0 rounded-r-xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Camera className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">Momento Único</h1>
            <p className="text-xs text-muted-foreground">Carregando...</p>
          </div>
        </div>
      </aside>
    );
  }

  return <SidebarfreelaContent />;
}
