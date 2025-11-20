"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button"
import Sidebar from "@/app/sidebar/page"
import { Users, MapPin, ShoppingBag, MoreVertical, Eye, Mail, Phone, Calendar } from 'lucide-react'

interface Client {
  id: string;
  name: string;
  city: string;
  sales: number;
  email: string;
  phone: string;
  since: string;
}

const clients: Client[] = [
  {
    id: "CLI-001",
    name: "Maria Silva",
    city: "São Paulo, SP",
    sales: 12,
    email: "maria.silva@example.com",
    phone: "(11) 98765-4321",
    since: "15/01/2023",
  },
  {
    id: "CLI-002",
    name: "João Santos",
    city: "Rio de Janeiro, RJ",
    sales: 8,
    email: "joao.santos@example.com",
    phone: "(21) 91234-5678",
    since: "22/03/2023",
  },
  {
    id: "CLI-003",
    name: "Ana Costa",
    city: "Belo Horizonte, MG",
    sales: 15,
    email: "ana.costa@example.com",
    phone: "(31) 98888-7777",
    since: "10/02/2023",
  },
  {
    id: "CLI-004",
    name: "Carlos Oliveira",
    city: "Brasília, DF",
    sales: 5,
    email: "carlos.oliveira@example.com",
    phone: "(61) 99999-8888",
    since: "05/05/2024",
  },
  {
    id: "CLI-005",
    name: "Fernanda Lima",
    city: "Curitiba, PR",
    sales: 20,
    email: "fernanda.lima@example.com",
    phone: "(41) 97777-6666",
    since: "18/09/2022",
  },
  {
    id: "CLI-006",
    name: "Roberto Alves",
    city: "Porto Alegre, RS",
    sales: 9,
    email: "roberto.alves@example.com",
    phone: "(51) 96666-5555",
    since: "30/11/2023",
  },
  {
    id: "CLI-007",
    name: "Juliana Pereira",
    city: "Salvador, BA",
    sales: 14,
    email: "juliana.pereira@example.com",
    phone: "(71) 95555-4444",
    since: "12/07/2022",
  },
  {
    id: "CLI-008",
    name: "Pedro Martins",
    city: "Recife, PE",
    sales: 7,
    email: "pedro.martins@example.com",
    phone: "(81) 94444-3333",
    since: "02/04/2024",
  },
  {
    id: "CLI-009",
    name: "Lucas Ferreira",
    city: "Fortaleza, CE",
    sales: 11,
    email: "lucas.ferreira@example.com",
    phone: "(85) 93333-2222",
    since: "25/08/2023",
  },
  {
    id: "CLI-010",
    name: "Patrícia Souza",
    city: "Manaus, AM",
    sales: 6,
    email: "patricia.souza@example.com",
    phone: "(92) 92222-1111",
    since: "19/06/2024",
  }
]

export default function ClientsPage() {
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleViewDetails = (client: Client) => {
    setSelectedClient(client);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <h1 className="text-3xl font-bold text-foreground text-center">Todos os Clientes</h1>
          
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Lista de Clientes</CardTitle>
              <CardDescription>Informações completas de todos os clientes cadastrados</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {clients.map((client) => (
                  <div
                    key={client.id}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{client.name}</p>
                        <p className="text-sm text-muted-foreground">{client.id}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        <span className="text-sm">{client.city}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 bg-accent/10 rounded-lg px-3 py-2">
                          <ShoppingBag className="h-4 w-4 text-accent" />
                          <span className="font-semibold text-foreground">{client.sales}</span>
                          <span className="text-sm text-muted-foreground">vendas</span>
                        </div>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                            <span className="sr-only">Abrir menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleViewDetails(client)} className="flex items-center gap-2 cursor-pointer">
                            <Eye className="h-4 w-4" />
                            Ver mais
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </main>

        {selectedClient && (
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogContent className="sm:max-w-[525px]">
              <DialogHeader>
                <DialogTitle className="text-2xl">{selectedClient.name}</DialogTitle>
                <DialogDescription>
                  Informações detalhadas do cliente.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">ID do Cliente:</span> {selectedClient.id}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Email:</span> {selectedClient.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Telefone:</span> {selectedClient.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Cidade:</span> {selectedClient.city}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Cliente desde:</span> {selectedClient.since}</p>
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="secondary">Fechar</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  )
}
