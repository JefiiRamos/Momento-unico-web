"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebarclient from "../sidebarclient/page";
import Link from "next/link";

export default function ScheduledServicesPage() {
  // Mock data for contracted services
  const contractedServices = [
    {
      id: "serv-001",
      title: "Ensaio de Família - Parque Ibirapuera",
      photographer: "Ana Paula Fotografia",
      date: "20/08/2024",
      status: "Aguardando Aprovação",
      statusColor: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    },
    {
      id: "serv-002",
      title: "Cobertura de Aniversário Infantil - João (5 anos)",
      photographer: "Estúdio Kids",
      date: "10/07/2024",
      status: "Concluído",
      statusColor: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    },
    {
      id: "serv-003",
      title: "Fotos de Produto - Loja Online 'Doce Lar'",
      photographer: "Foto Estúdio SP",
      date: "01/09/2024",
      status: "Em Andamento",
      statusColor: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    },
    {
      id: "serv-004",
      title: "Ensaio Gestante - Mariana",
      photographer: "Luz e Amor Fotografia",
      date: "05/07/2024",
      status: "Cancelado",
      statusColor: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebarclient />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground text-center">Meus Serviços Agendados</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {contractedServices.map((service) => (
            <Card key={service.id} className="flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg">{service.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex-grow space-y-3">
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Fotógrafo:</span> {service.photographer}
                </p>
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Data do Serviço:</span> {service.date}
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <span className="font-semibold text-foreground text-sm">Status:</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${service.statusColor}`}>
                    {service.status}
                  </span>
                </div>
              </CardContent>
              <div className="p-6 pt-0 flex flex-col gap-2">
                <Link href={`/client/services/${service.id}`}>
                  <Button variant="outline" className="w-full">Ver Detalhes</Button>
                </Link>
                {service.status === 'Concluído' && (
                  <>
                    <Button className="w-full">Visualizar fotos</Button>
                    <Button variant="secondary" className="w-full">Avaliar fotógrafo</Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}