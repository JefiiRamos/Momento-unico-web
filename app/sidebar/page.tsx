import { Home, DollarSign, Users, ClipboardList, Calendar, Camera, Bell, User, LogOut, StickyNote } from "lucide-react";
import Link from "next/link";

export default function Sidebar() {
  return (
    <aside className="w-64 h-screen bg-card border-r border-border p-6 flex flex-col gap-6 shadow-lg sticky top-0 rounded-r-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Camera className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Momento Único</h1>
          <p className="text-sm text-muted-foreground">Painel Administrativo</p>
        </div>
      </div>

      <nav className="flex flex-col gap-3 text-sm flex-1">
        <Link href="/dashboard" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Home size={18} /> Dashboard
        </Link>
        <Link href="/payments" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <DollarSign size={18} /> Pagamentos
        </Link>

        <Link href="/clients" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Users size={18} /> Todos os Clientes
        </Link>

        <Link href="/freelancers" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Users size={18} /> Freelancers
        </Link>

        {/* <Link href="/price" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <ClipboardList size={18} /> Cotação e Melhoria
        </Link> */}

        <Link href="/notifications" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <Bell size={18} /> Notificações
        </Link>

        <Link href="/works" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <ClipboardList size={18} /> Trabalhos
        </Link>

        <Link href="/notafiscal" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap">
          <StickyNote  size={18} /> Notas Fiscais
        </Link>
      </nav>

      <div className="mt-auto flex gap-3">
        {/* <Link href="profile" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors border border-border rounded-lg px-4 py-3 hover:bg-accent/50 whitespace-nowrap text-sm flex-1">
          <User size={18} /> Perfil
        </Link> */}
        <Link href="/" className="flex items-center justify-center bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors whitespace-nowrap text-sm">
          <LogOut size={18} />
        </Link>
      </div>
    </aside>
  );
}