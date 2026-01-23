'use client';

import { Home, DollarSign, Users, ClipboardList, Calendar, Camera, Bell, User, LogOut, StickyNote, Settings, FileText, UserCog, UserCheck, MessageSquare, Smartphone, ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { signOut } from 'next-auth/react';
import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";

function SidebarContent() {
  const { data: session } = useSession();
  const [usersOpen, setUsersOpen] = useState(false);

  const handleLogout = async () => {
    await signOut({
      callbackUrl: '/sigin',
    });
  };

  return (
    <aside className="w-64 h-screen bg-card border-r border-border p-6 flex flex-col gap-6 shadow-lg sticky top-0 rounded-r-xl overflow-hidden">
      <div className="flex items-center gap-3 mb-4 flex-shrink-0">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Camera className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground">Momento Único</h1>
          <p className="text-xs text-muted-foreground">Painel Administrativo</p>
        </div>
      </div>

      <nav className="flex flex-col gap-3 text-sm flex-1 overflow-y-auto min-h-0">
        <Link href="/dashboard" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Home size={18} /> Dashboard
        </Link>

        <Collapsible open={usersOpen} onOpenChange={setUsersOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
            <div className="flex items-center gap-3">
              <Users size={18} /> Usuários
            </div>
            {usersOpen ? (
              <ChevronDown size={16} className="text-muted-foreground" />
            ) : (
              <ChevronRight size={16} className="text-muted-foreground" />
            )}
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 space-y-2 pl-4 border-l-2 border-border ml-4">
            <Link href="/freelancers" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
              <UserCog size={18} /> Freelancers
            </Link>
            <Link href="/clients" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
              <UserCheck size={18} /> Clientes
            </Link>
          </CollapsibleContent>
        </Collapsible>

        <Link href="/works" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <ClipboardList size={18} /> Trabalhos
        </Link>

        <Link href="/solicitacoes-admin" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <StickyNote size={18} /> Solicitações
        </Link>

        <Link href="/agendas" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Calendar size={18} /> Agenda e Eventos
        </Link>

        <Link href="/notafiscal" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <FileText size={18} /> Notas Fiscais
        </Link>

        <Link href="/payments" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <DollarSign size={18} /> Pagamentos
        </Link>

        <Link href="/notificationsadmin" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Bell size={18} /> Notificações
        </Link>

        <Link href="/chat" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <MessageSquare size={18} /> Chat WhatsApp
        </Link>

        <Link href="/chat-interno" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <MessageSquare size={18} /> Chat Interno
        </Link>

        <Link href="/admin/suporte" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <StickyNote size={18} /> Suporte
        </Link>

        <Link href="/whatsapp-config" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Smartphone size={18} /> Configurar
        </Link>
      </nav>

      <div className="mt-auto flex gap-3 flex-shrink-0 pt-4 border-t border-border">
        <button
          onClick={handleLogout}
          className="flex items-center justify-center bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors whitespace-nowrap text-sm w-full"
        >
          <LogOut size={18} className="mr-2" />
          Sair
        </button>
      </div>
    </aside>
  );
}

export default function Sidebar() {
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

  return <SidebarContent />;
}