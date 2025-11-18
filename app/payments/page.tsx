import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Sidebar from "@/app/sidebar/page"
import { DollarSign } from 'lucide-react'

const payments = [
  {
    id: "PAY-001",
    clientName: "Maria Silva",
    value: "R$ 2.500,00",
    status: "pendente"
  },
  {
    id: "PAY-002",
    clientName: "João Santos",
    value: "R$ 1.800,00",
    status: "concluída"
  },
  {
    id: "PAY-003",
    clientName: "Ana Costa",
    value: "R$ 3.200,00",
    status: "em andamento"
  },
  {
    id: "PAY-004",
    clientName: "Carlos Oliveira",
    value: "R$ 950,00",
    status: "pendente"
  },
  {
    id: "PAY-005",
    clientName: "Fernanda Lima",
    value: "R$ 4.500,00",
    status: "concluída"
  },
  {
    id: "PAY-006",
    clientName: "Roberto Alves",
    value: "R$ 1.200,00",
    status: "em andamento"
  },
  {
    id: "PAY-007",
    clientName: "Juliana Pereira",
    value: "R$ 2.800,00",
    status: "pendente"
  },
  {
    id: "PAY-008",
    clientName: "Pedro Martins",
    value: "R$ 1.500,00",
    status: "concluída"
  }
]

const statusConfig = {
  "pendente": { label: "Pendente", className: "bg-chart-5/10 text-chart-5 border-chart-5/20" },
  "em andamento": { label: "Em Andamento", className: "bg-primary/10 text-primary border-primary/20" },
  "concluída": { label: "Concluída", className: "bg-chart-4/10 text-chart-4 border-chart-4/20" }
}

export default function PaymentsPage() {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <h1 className="text-3xl font-bold text-foreground text-center">Pagamentos</h1>
          
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Processos de Pagamento</CardTitle>
              <CardDescription>Lista de todos os pagamentos e seus respectivos estados</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <DollarSign className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{payment.clientName}</p>
                        <p className="text-sm text-muted-foreground">{payment.id}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-semibold text-lg text-foreground">{payment.value}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={statusConfig[payment.status as keyof typeof statusConfig].className}
                      >
                        {statusConfig[payment.status as keyof typeof statusConfig].label}
                      </Badge>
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

