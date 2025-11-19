"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button"
import Sidebar from "@/app/sidebar/page"
import { Users, MapPin, MoreVertical, Eye, CheckCircle, Clock, Briefcase } from 'lucide-react'

const freelancers = [
  {
    id: "FRE-001",
    name: "Ana Paula Fotografia",
    fullName: "Ana Paula da Silva",
    cnpj: "12.345.678/0001-99",
    address: "Rua das Flores, 123, São Paulo, SP",
    city: "São Paulo, SP",
    processes: { completed: 25, pending: 2, inProgress: 5 }
  },
  {
    id: "FRE-002",
    name: "Estúdio Kids",
    fullName: "Marcos Rocha (Estúdio Kids)",
    cnpj: "23.456.789/0001-00",
    address: "Avenida Copacabana, 456, Rio de Janeiro, RJ",
    city: "Rio de Janeiro, RJ",
    processes: { completed: 18, pending: 1, inProgress: 2 }
  },
  {
    id: "FRE-003",
    name: "Foto Estúdio SP",
    fullName: "Foto Estúdio SP Ltda.",
    cnpj: "34.567.890/0001-11",
    address: "Rua da Bahia, 789, Belo Horizonte, MG",
    city: "Belo Horizonte, MG",
    processes: { completed: 32, pending: 5, inProgress: 8 }
  },
  {
    id: "FRE-004",
    name: "Luz e Amor Fotografia",
    fullName: "Carla Mendes",
    cnpj: "45.678.901/0001-22",
    address: "Setor Hoteleiro Sul, Q. 2, Brasília, DF",
    city: "Brasília, DF",
    processes: { completed: 10, pending: 0, inProgress: 1 }
  },
  {
    id: "FRE-005",
    name: "Carlos Vieira",
    fullName: "Carlos Alberto Vieira",
    cnpj: "56.789.012/0001-33",
    address: "Rua das Araucárias, 321, Curitiba, PR",
    city: "Curitiba, PR",
    processes: { completed: 40, pending: 3, inProgress: 4 }
  },
  {
    id: "FRE-006",
    name: "Juliana Pereira",
    fullName: "Juliana Martins Pereira",
    cnpj: "67.890.123/0001-44",
    address: "Avenida Sete de Setembro, 654, Porto Alegre, RS",
    city: "Porto Alegre, RS",
    processes: { completed: 22, pending: 1, inProgress: 3 }
  }
]

export default function FreelancersPage() {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <h1 className="text-3xl font-bold text-foreground text-center">Todos os Freelancers</h1>
          
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Lista de Freelancers</CardTitle>
              <CardDescription>Informações e status de todos os fotógrafos cadastrados</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {freelancers.map((freelancer) => (
                  <Dialog key={freelancer.id}>
                    <div
                    key={freelancer.id}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{freelancer.name}</p>
                        <p className="text-sm text-muted-foreground">{freelancer.id}</p>
                      </div>
                    </div>
                    
                    <div className="hidden md:flex items-center gap-6">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        <span className="text-sm">{freelancer.city}</span>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1.5" title="Trabalhos Concluídos">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="font-semibold">{freelancer.processes.completed}</span>
                        </div>
                        <div className="flex items-center gap-1.5" title="Trabalhos em Andamento">
                          <Clock className="h-4 w-4 text-blue-500" />
                          <span className="font-semibold">{freelancer.processes.inProgress}</span>
                        </div>
                        <div className="flex items-center gap-1.5" title="Trabalhos Pendentes">
                          <Briefcase className="h-4 w-4 text-yellow-500" />
                          <span className="font-semibold">{freelancer.processes.pending}</span>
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
                          <DialogTrigger asChild>
                            <DropdownMenuItem className="flex items-center gap-2 cursor-pointer">
                              <Eye className="h-4 w-4" />
                              Ver mais
                            </DropdownMenuItem>
                          </DialogTrigger>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                    <DialogContent className="sm:max-w-lg">
                      <DialogHeader>
                        <DialogTitle>Perfil de {freelancer.name}</DialogTitle>
                        <DialogDescription>
                          Informações detalhadas do freelancer.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-3 py-4 text-sm">
                        <p><span className="font-semibold text-foreground">Nome Completo:</span> <span className="text-muted-foreground">{freelancer.fullName}</span></p>
                        <p><span className="font-semibold text-foreground">CNPJ:</span> <span className="text-muted-foreground">{freelancer.cnpj}</span></p>
                        <p><span className="font-semibold text-foreground">Endereço:</span> <span className="text-muted-foreground">{freelancer.address}</span></p>
                      </div>
                      <div className="flex justify-end pt-4 border-t">
                        <Button variant="outline">Alterar Informações</Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                ))}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}
