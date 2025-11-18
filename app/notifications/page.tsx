import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Sidebar from "@/app/sidebar/page"
import { Bell, Clock } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale/pt-BR'

interface Notification {
  id: string
  title: string
  description: string
  timestamp: Date
}

const notifications: Notification[] = [
  {
    id: "1",
    title: "Novo cliente cadastrado",
    description: "Maria Silva acabou de se cadastrar na plataforma e está aguardando aprovação.",
    timestamp: new Date(2025, 0, 15, 14, 30)
  },
  {
    id: "2",
    title: "Pagamento recebido",
    description: "O pagamento de R$ 1.500,00 do projeto 'Sessão de Fotos Corporativa' foi confirmado.",
    timestamp: new Date(2025, 0, 15, 12, 15)
  },
  {
    id: "3",
    title: "Projeto em atraso",
    description: "O projeto 'Evento de Lançamento' está próximo do prazo de entrega. Verifique o status.",
    timestamp: new Date(2025, 0, 15, 10, 45)
  },
  {
    id: "4",
    title: "Nova mensagem recebida",
    description: "Você recebeu uma nova mensagem de João Santos sobre o projeto 'Fotografia de Produto'.",
    timestamp: new Date(2025, 0, 15, 9, 20)
  },
  {
    id: "5",
    title: "Fatura vencida",
    description: "A fatura #INV-2024-001 está vencida há 2 dias. Entre em contato com o cliente.",
    timestamp: new Date(2025, 0, 14, 16, 0)
  },
  {
    id: "6",
    title: "Revisão de perfil solicitada",
    description: "Ana Costa solicitou uma revisão do seu perfil de freelancer. Verifique as solicitações.",
    timestamp: new Date(2025, 0, 14, 11, 30)
  },
  {
    id: "7",
    title: "Projeto concluído",
    description: "O projeto 'Fotografia de Casamento' foi marcado como concluído pelo cliente.",
    timestamp: new Date(2025, 0, 13, 15, 45)
  },
  {
    id: "8",
    title: "Nova avaliação recebida",
    description: "Você recebeu uma avaliação de 5 estrelas de Carlos Oliveira pelo projeto 'Fotos de Aniversário'.",
    timestamp: new Date(2025, 0, 13, 10, 0)
  }
]

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <div className="flex items-center justify-center">
            <h1 className="text-3xl font-bold text-foreground text-center">Notificações</h1>
          </div>
          
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Central de Notificações</CardTitle>
              <CardDescription>
                Acompanhe todas as atualizações e eventos importantes da plataforma
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className="flex flex-col gap-2 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                  >
                    <h3 className="font-semibold text-foreground">
                      {notification.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {notification.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>
                        {format(notification.timestamp, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR })}
                      </span>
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
