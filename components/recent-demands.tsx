import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, MapPin } from 'lucide-react'

const demands = [
  {
    id: "DEM-001",
    title: "Ensaio Fotográfico - Casamento",
    freelancer: "Ana Silva",
    location: "São Paulo, SP",
    status: "em andamento",
    date: "15/01/2025"
  },
  {
    id: "DEM-002",
    title: "Fotografia Corporativa",
    freelancer: "Carlos Souza",
    location: "Rio de Janeiro, RJ",
    status: "pendente",
    date: "18/01/2025"
  },
  {
    id: "DEM-003",
    title: "Cobertura de Evento",
    freelancer: "Mariana Costa",
    location: "Belo Horizonte, MG",
    status: "concluída",
    date: "12/01/2025"
  },
  {
    id: "DEM-004",
    title: "Sessão de Produtos",
    freelancer: "Pedro Lima",
    location: "Brasília, DF",
    status: "em andamento",
    date: "20/01/2025"
  }
]

const statusConfig = {
  "pendente": { label: "Pendente", className: "bg-chart-5/10 text-chart-5 border-chart-5/20" },
  "em andamento": { label: "Em Andamento", className: "bg-primary/10 text-primary border-primary/20" },
  "concluída": { label: "Concluída", className: "bg-chart-4/10 text-chart-4 border-chart-4/20" }
}

export function RecentDemands() {
  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle>Demandas Recentes</CardTitle>
        <CardDescription>Últimas atualizações de trabalhos</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {demands.map((demand) => (
            <div
              key={demand.id}
              className="flex items-start gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-foreground">{demand.title}</p>
                    <p className="text-sm text-muted-foreground">{demand.id}</p>
                  </div>
                  <Badge
                    variant="outline"
                    className={statusConfig[demand.status as keyof typeof statusConfig].className}
                  >
                    {statusConfig[demand.status as keyof typeof statusConfig].label}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{demand.location}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{demand.date}</span>
                  </div>
                </div>
                <p className="text-sm text-foreground">
                  Freelancer: <span className="font-medium">{demand.freelancer}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
