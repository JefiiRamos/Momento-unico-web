import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import Sidebar from "@/app/sidebar/page"
import { Users, MapPin, ShoppingBag, MoreVertical, Eye } from 'lucide-react'
import Link from 'next/link'

const clients = [
  {
    id: "CLI-001",
    name: "Maria Silva",
    city: "São Paulo, SP",
    sales: 12
  },
  {
    id: "CLI-002",
    name: "João Santos",
    city: "Rio de Janeiro, RJ",
    sales: 8
  },
  {
    id: "CLI-003",
    name: "Ana Costa",
    city: "Belo Horizonte, MG",
    sales: 15
  },
  {
    id: "CLI-004",
    name: "Carlos Oliveira",
    city: "Brasília, DF",
    sales: 5
  },
  {
    id: "CLI-005",
    name: "Fernanda Lima",
    city: "Curitiba, PR",
    sales: 20
  },
  {
    id: "CLI-006",
    name: "Roberto Alves",
    city: "Porto Alegre, RS",
    sales: 9
  },
  {
    id: "CLI-007",
    name: "Juliana Pereira",
    city: "Salvador, BA",
    sales: 14
  },
  {
    id: "CLI-008",
    name: "Pedro Martins",
    city: "Recife, PE",
    sales: 7
  },
  {
    id: "CLI-009",
    name: "Lucas Ferreira",
    city: "Fortaleza, CE",
    sales: 11
  },
  {
    id: "CLI-010",
    name: "Patrícia Souza",
    city: "Manaus, AM",
    sales: 6
  }
]

export default function ClientsPage() {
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
                          <DropdownMenuItem asChild>
                            <Link href={`/clients/${client.id}`} className="flex items-center gap-2 cursor-pointer">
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

