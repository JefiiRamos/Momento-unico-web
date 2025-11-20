import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Sidebarclient from "../sidebarclient/page"
import { Clock } from 'lucide-react'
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
    title: "Fotos disponíveis para download!",
    description: "Suas fotos do evento 'Casamento de Ana e Bruno' foram postadas e já estão disponíveis para download e seleção.",
    timestamp: new Date(2025, 0, 15, 14, 30)
  },
  {
    id: "2",
    title: "Nova proposta recebida",
    description: "O fotógrafo 'Carlos Mendes' enviou uma proposta para o seu evento 'Ensaio Corporativo'.",
    timestamp: new Date(2025, 0, 15, 12, 15)
  },
  {
    id: "3",
    title: "Lembrete de Agendamento",
    description: "Seu ensaio fotográfico 'Retratos de Família' com a fotógrafa 'Juliana Alves' está agendado para amanhã às 10:00.",
    timestamp: new Date(2025, 0, 15, 10, 45)
  },
  {
    id: "4",
    title: "Pagamento confirmado",
    description: "O pagamento da fatura para o projeto 'Fotografia de Produto' foi confirmado com sucesso.",
    timestamp: new Date(2025, 0, 15, 9, 20)
  },
  {
    id: "5",
    title: "Proposta aceita",
    description: "Você aceitou a proposta de 'Mariana Costa' para o evento 'Aniversário Infantil'. O fotógrafo foi notificado.",
    timestamp: new Date(2025, 0, 14, 16, 0)
  },
  {
    id: "6",
    title: "Nova mensagem do fotógrafo",
    description: "'Carlos Mendes' enviou uma nova mensagem sobre o projeto 'Ensaio Corporativo'.",
    timestamp: new Date(2025, 0, 14, 11, 30)
  },
  {
    id: "7",
    title: "Seleção de fotos recebida",
    description: "Recebemos sua seleção de fotos para o álbum do 'Casamento de Ana e Bruno'. O fotógrafo iniciará a diagramação.",
    timestamp: new Date(2025, 0, 13, 15, 45)
  },
  {
    id: "8",
    title: "Avalie o serviço prestado",
    description: "O projeto 'Aniversário Infantil' foi concluído. Por favor, avalie o trabalho de 'Mariana Costa'.",
    timestamp: new Date(2025, 0, 13, 10, 0)
  }
]

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebarclient />
      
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
