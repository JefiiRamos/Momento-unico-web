"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebarfreela from "../sidebarfreela/page"; // Temporário: idealmente seria uma SidebarClient
import Link from "next/link";
import Sidebarclient from "../sidebarclient/page";

export default function ClientDashboardPage() {
  // Mock data for contracted services
  const contractedServices = [
    {
      id: "serv-001",
      title: "Ensaio de Família - Parque Ibirapuera",
      photographer: "Ana Paula Fotografia",
      date: "20/08/2024",
      status: "Aguardando Aprovação",
      statusColor: "bg-yellow-100 text-yellow-800",
      details: "Sessão de fotos para a família Silva no Parque Ibirapuera. Fotos entregues para seleção.",
    },
    {
      id: "serv-002",
      title: "Cobertura de Aniversário Infantil - João (5 anos)",
      photographer: "Estúdio Kids",
      date: "10/07/2024",
      status: "Concluído",
      statusColor: "bg-green-100 text-green-800",
      details: "Cobertura completa da festa de aniversário de 5 anos do João. Fotos entregues e aprovadas.",
    },
    {
      id: "serv-003",
      title: "Fotos de Produto - Loja Online 'Doce Lar'",
      photographer: "Foto Estúdio SP",
      date: "01/09/2024",
      status: "Em Andamento",
      statusColor: "bg-blue-100 text-blue-800",
      details: "Fotografia de 20 produtos para o catálogo da loja online 'Doce Lar'. Agendamento da sessão para 25/08.",
    },
    {
      id: "serv-004",
      title: "Ensaio Gestante - Mariana",
      photographer: "Luz e Amor Fotografia",
      date: "05/07/2024",
      status: "Cancelado",
      statusColor: "bg-red-100 text-red-800",
      details: "Ensaio gestante cancelado pelo cliente devido a imprevistos. Reembolso processado.",
    },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebarclient />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">

        
        <h1 className="text-3xl font-bold text-foreground text-center">Dashboard</h1>

        
      </main>
    </div>
  );
}