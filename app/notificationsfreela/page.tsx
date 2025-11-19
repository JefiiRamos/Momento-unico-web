import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Sidebarfreela from "../sidebarfreela/page"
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
    title: "Proposta aceita!",
    description: "Sua proposta para o trabalho 'Casamento de Ana e Bruno' foi aceita. Entre em contato para alinhar os detalhes.",
    timestamp: new Date(2025, 0, 15, 14, 30)
  },
  {
    id: "2",
    title: "Prazo se aproximando",
    description: "O prazo para a entrega do projeto 'Ensaio Corporativo - Tech Solutions' é em 3 dias.",
    timestamp: new Date(2025, 0, 15, 12, 15)
  },
  {
    id: "3",
    title: "Pagamento recebido",
    description: "Você recebeu um pagamento de R$ 1.200,00 referente ao projeto 'Fotografia de Produto - VesteBem'.",
    timestamp: new Date(2025, 0, 15, 10, 45)
  },
  {
    id: "4",
    title: "Nova mensagem recebida",
    description: "O cliente 'Imobiliária Prime' enviou uma nova mensagem sobre o trabalho 'Fotografia de Imóveis'.",
    timestamp: new Date(2025, 0, 15, 9, 20)
  },
  {
    id: "5",
    title: "Novo trabalho disponível",
    description: "Um novo trabalho de 'Cobertura de Evento' foi publicado na sua região. Confira os detalhes e envie sua proposta.",
    timestamp: new Date(2025, 0, 14, 16, 0)
  },
  {
    id: "6",
    title: "Lembrete de agendamento",
    description: "Seu ensaio fotográfico com a cliente 'Mariana Costa' está agendado para amanhã às 10:00.",
    timestamp: new Date(2025, 0, 14, 11, 30)
  },
  {
    id: "7",
    title: "Nova avaliação recebida",
    description: "Você recebeu uma avaliação de 5 estrelas de 'Tech Solutions Ltda.' pelo último trabalho concluído.",
    timestamp: new Date(2025, 0, 13, 15, 45)
  },
  {
    id: "8",
    title: "Entrega confirmada",
    description: "O cliente confirmou o recebimento das fotos do projeto 'Aniversário Infantil'. O pagamento será liberado em breve.",
    timestamp: new Date(2025, 0, 13, 10, 0)
  }
]

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebarfreela />
      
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
