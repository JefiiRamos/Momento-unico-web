"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Sidebarclient from "../sidebarclient/page";
import { Download, Star, Globe } from "lucide-react";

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
      details: {
        location: "Parque Ibirapuera, São Paulo, SP",
        duration: "2 horas",
        price: "R$ 850,00",
        observations: "Levar duas trocas de roupa. Chegar com 15 minutos de antecedência."
      },
      photographerDetails: {
        email: "contato@anapaulafoto.com",
        phone: "(11) 98765-4321",
        portfolio: "https://anapaulafoto.com"
      }
    },
    {
      id: "serv-002",
      title: "Cobertura de Aniversário Infantil - João (5 anos)",
      photographer: "Estúdio Kids",
      date: "10/07/2024",
      status: "Concluído",
      statusColor: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
      details: {
        location: "Buffet Mundo Mágico, Rua das Festas, 123",
        duration: "4 horas",
        price: "R$ 1.500,00",
        observations: "Foco no aniversariante e nos avós. Fotos espontâneas."
      },
      photographerDetails: {
        email: "contato@estudiokids.com",
        phone: "(21) 91234-5678",
        portfolio: "https://estudiokids.com"
      }
    },
    {
      id: "serv-003",
      title: "Fotos de Produto - Loja Online 'Doce Lar'",
      photographer: "Foto Estúdio SP",
      date: "01/09/2024",
      status: "Em Andamento",
      statusColor: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
      details: {
        location: "Estúdio do fotógrafo",
        duration: "1 dia",
        price: "R$ 2.200,00",
        observations: "Fundo branco para todas as fotos. Entregar 50 fotos tratadas."
      },
      photographerDetails: {
        email: "orcamento@fotoestudiosp.com",
        phone: "(11) 99999-8888",
        portfolio: "https://fotoestudiosp.com"
      }
    },
    {
      id: "serv-004",
      title: "Ensaio Gestante - Mariana",
      photographer: "Luz e Amor Fotografia",
      date: "05/07/2024",
      status: "Cancelado",
      statusColor: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
      details: {
        location: "Praia do Tombo, Guarujá, SP",
        duration: "3 horas",
        price: "R$ 1.100,00",
        observations: "Cliente solicitou cancelamento por motivos pessoais."
      },
      photographerDetails: {
        email: "contato@luzamor.com",
        phone: "(13) 98888-7777",
        portfolio: "https://luzamor.com"
      }
    },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebarclient />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground text-center">Meus Serviços Agendados</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {contractedServices.map((service) => (
            <Dialog key={service.id}>
              <Card className="flex flex-col">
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
              <div className="p-6 pt-0 space-y-2">
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">Ver Detalhes</Button>
                  </DialogTrigger>
                {service.status === "Concluído" && (
                  <>
                    <Button className="w-full">
                      <Download className="mr-2 h-4 w-4" />
                      Download das Fotos
                    </Button>
                    <Button variant="secondary" className="w-full">
                      <Star className="mr-2 h-4 w-4" />
                      Avaliar Serviço
                    </Button>
                  </>
                )}
              </div>
            </Card>
            <DialogContent className="sm:max-w-[625px]">
                <DialogHeader>
                  <DialogTitle className="text-2xl">{service.title}</DialogTitle>
                  <DialogDescription>
                    Detalhes completos do serviço agendado e informações do fotógrafo.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-lg">Detalhes do Serviço</h4>
                    <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Data:</span> {service.date}</p>
                    <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Local:</span> {service.details.location}</p>
                    <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Duração:</span> {service.details.duration}</p>
                    <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Valor:</span> {service.details.price}</p>
                    <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Observações:</span> {service.details.observations}</p>
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-lg">Informações do Fotógrafo</h4>
                    <p className="text-sm font-semibold text-foreground">{service.photographer}</p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <a href={service.photographerDetails.portfolio} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary">
                        <Globe className="h-4 w-4" />
                        <span>Portfólio</span>
                      </a>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="secondary">
                      Fechar
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ))}
        </div>
      </main>
    </div>
  );
}