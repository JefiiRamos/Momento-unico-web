import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import Sidebar from "@/app/sidebar/page"
import { Users, MapPin, MoreVertical, Eye, CheckCircle, Clock, Briefcase } from 'lucide-react'
import Link from 'next/link'

const freelancers = [
  {
    id: "FRE-001",
    name: "Ana Paula Fotografia",
    city: "São Paulo, SP",
    processes: { completed: 25, pending: 2, inProgress: 5 }
  },
  {
    id: "FRE-002",
    name: "Estúdio Kids",
    city: "Rio de Janeiro, RJ",
    processes: { completed: 18, pending: 1, inProgress: 2 }
  },
  {
    id: "FRE-003",
    name: "Foto Estúdio SP",
    city: "Belo Horizonte, MG",
    processes: { completed: 32, pending: 5, inProgress: 8 }
  },
  {
    id: "FRE-004",
    name: "Luz e Amor Fotografia",
    city: "Brasília, DF",
    processes: { completed: 10, pending: 0, inProgress: 1 }
  },
  {
    id: "FRE-005",
    name: "Carlos Vieira",
    city: "Curitiba, PR",
    processes: { completed: 40, pending: 3, inProgress: 4 }
  },
  {
    id: "FRE-006",
    name: "Juliana Pereira",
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
                          <DropdownMenuItem asChild>
                            <Link href={`/freelancers/${freelancer.id}`} className="flex items-center gap-2 cursor-pointer">
                              <Eye className="h-4 w-4" />
                              Ver mais
                            </Link>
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
      </div>
    </div>
  )
}
