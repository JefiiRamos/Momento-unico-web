import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Briefcase, CheckCircle, CalendarDays, Clock } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";  
import Sidebar from "../sidebar/page";
import Sidebarfreela from "../sidebarfreela/page";


export default function FreelancerDashboardPage() {
  // Mock data for demonstration
  const stats = [
    {
      title: "Trabalhos Ativos",
      value: "5",
      description: "Você tem 5 projetos em andamento.",
      icon: Briefcase,
    },
    {
      title: "Trabalhos Concluídos",
      value: "23",
      description: "Total de trabalhos finalizados até agora.",
      icon: CheckCircle,
    },
    {
      title: "Pagamentos Pendentes",
      value: "R$ 1.250,00",
      description: "Valor a receber dos trabalhos concluídos.",
      icon: DollarSign,
    },
    {
      title: "Ganhos Totais (Mês)",
      value: "R$ 3.500,00",
      description: "Seus ganhos neste mês.",
      icon: DollarSign,
    },
  ];

  const recentJobs = [
    {
      id: "job-001",
      title: "Ensaio Fotográfico Corporativo",
      client: "Tech Solutions Ltda.",
      date: "15/07/2024",
      status: "Concluído",
      statusColor: "text-green-500",
    },
    {
      id: "job-002",
      title: "Cobertura de Evento - Lançamento de Produto",
      client: "Inovação Digital S.A.",
      date: "10/07/2024",
      status: "Concluído",
      statusColor: "text-green-500",
    },
    {
      id: "job-003",
      title: "Fotografia de Imóveis - Apartamento Luxo",
      client: "Imobiliária Prime",
      date: "05/07/2024",
      status: "Pagamento Pendente",
      statusColor: "text-yellow-500",
    },
  ];

  const upcomingAppointments = [
    {
      id: "app-001",
      title: "Reunião com Cliente - Projeto X",
      date: "20/07/2024",
      time: "10:00 AM",
      location: "Online",
    },
    {
      id: "app-002",
      title: "Sessão de Fotos - Casamento",
      date: "25/07/2024",
      time: "02:00 PM",
      location: "Fazenda Santa Clara",
    },
  ];

  return (
        
  <div className="flex">
    <Sidebarfreela /> 
    <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground text-center">Seja bem vindo novamente!</h1>

      </main>
  </div>
  );
}