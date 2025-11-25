'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Sidebar from "@/app/sidebar/page"
import { DollarSign } from 'lucide-react'

interface Payment {
  id: number;
  amount: number;
  method: string;
  status: string;
  createdAt: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
}

const statusConfig = {
  pendente: { label: "Pendente", className: "bg-chart-5/10 text-chart-5 border-chart-5/20" },
  "em andamento": { label: "Em Andamento", className: "bg-primary/10 text-primary border-primary/20" },
  concluida: { label: "Concluída", className: "bg-chart-4/10 text-chart-4 border-chart-4/20" },
  pago: { label: "Pago", className: "bg-chart-4/10 text-chart-4 border-chart-4/20" },
  cancelado: { label: "Cancelado", className: "bg-red-500/10 text-red-500 border-red-500/20" },
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const response = await fetch('/api/payments')
        if (!response.ok) {
          throw new Error('Falha ao buscar pagamentos')
        }
        const data = await response.json()
        setPayments(data)
      } catch (error) {
        console.error(error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchPayments()
  }, [])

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
                {isLoading ? (
                  <p className="text-center text-muted-foreground">Carregando pagamentos...</p>
                ) : payments.length === 0 ? (
                  <p className="text-center text-muted-foreground">Nenhum pagamento encontrado.</p>
                ) : (
                  payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <DollarSign className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{payment.user.name}</p>
                          <p className="text-sm text-muted-foreground">ID: {payment.id}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-semibold text-lg text-foreground">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(payment.amount)}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={statusConfig[payment.status.toLowerCase() as keyof typeof statusConfig]?.className}
                        >
                          {statusConfig[payment.status.toLowerCase() as keyof typeof statusConfig]?.label || payment.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}
