'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Sidebar from '../../sidebar/page';
import { MessageSquare, Send, Clock, CheckCircle2, XCircle, AlertCircle, User, Mail, Phone } from 'lucide-react';
import { toast } from 'react-toastify';
import { ToastContainer } from 'react-toastify';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type SupportTicket = {
  id: number;
  category: string;
  subject: string;
  message: string;
  status: 'ABERTO' | 'EM_ANDAMENTO' | 'RESPONDIDO' | 'FECHADO';
  adminReply: string | null;
  repliedAt: Date | null;
  createdAt: Date;
  user: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
  };
};

const categoryLabels: Record<string, string> = {
  'problema-tecnico': 'Problema Técnico',
  'duvida': 'Dúvida',
  'sugestao': 'Sugestão',
  'reclamacao': 'Reclamação',
  'outro': 'Outro',
};

const statusLabels: Record<string, string> = {
  'ABERTO': 'Aberto',
  'EM_ANDAMENTO': 'Em Andamento',
  'RESPONDIDO': 'Respondido',
  'FECHADO': 'Fechado',
};

const statusColors: Record<string, string> = {
  'ABERTO': 'bg-yellow-500',
  'EM_ANDAMENTO': 'bg-blue-500',
  'RESPONDIDO': 'bg-green-500',
  'FECHADO': 'bg-gray-500',
};

export default function AdminSuportePage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [reply, setReply] = useState('');
  const [replying, setReplying] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    loadTickets();
  }, [statusFilter]);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const url = statusFilter === 'all' 
        ? '/api/support/tickets'
        : `/api/support/tickets?status=${statusFilter}`;
      
      const res = await fetch(url);
      if (!res.ok) throw new Error('Erro ao carregar tickets');
      
      const data = await res.json();
      setTickets(data.tickets || []);
    } catch (error) {
      console.error('Erro ao carregar tickets:', error);
      toast.error('Erro ao carregar tickets de suporte');
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async () => {
    if (!selectedTicket || !reply.trim()) {
      toast.error('Digite uma resposta');
      return;
    }

    try {
      setReplying(true);
      const res = await fetch(`/api/support/tickets/${selectedTicket.id}/reply`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reply: reply.trim(),
          status: 'RESPONDIDO',
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao responder');
      }

      toast.success('Resposta enviada com sucesso! O cliente será notificado.');
      setReply('');
      setSelectedTicket(null);
      await loadTickets();
    } catch (error: any) {
      console.error('Erro ao responder ticket:', error);
      toast.error(error.message || 'Erro ao responder ticket');
    } finally {
      setReplying(false);
    }
  };

  const handleStatusChange = async (ticketId: number, newStatus: string) => {
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}/reply`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reply: 'Status alterado',
          status: newStatus,
        }),
      });

      if (!res.ok) throw new Error('Erro ao atualizar status');

      toast.success('Status atualizado');
      await loadTickets();
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket(null);
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao atualizar status');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <main className="flex-1 container mx-auto px-4 py-8 flex items-center justify-center">
          <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <ToastContainer position="top-right" autoClose={3000} />
      <Sidebar />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Tickets de Suporte</h1>
            <p className="text-muted-foreground">Gerencie e responda aos tickets de suporte dos clientes</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="ABERTO">Abertos</SelectItem>
                <SelectItem value="EM_ANDAMENTO">Em Andamento</SelectItem>
                <SelectItem value="RESPONDIDO">Respondidos</SelectItem>
                <SelectItem value="FECHADO">Fechados</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lista de Tickets */}
          <div className="lg:col-span-2 space-y-4">
            {tickets.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Nenhum ticket encontrado</p>
                </CardContent>
              </Card>
            ) : (
              tickets.map((ticket) => (
                <Card
                  key={ticket.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedTicket?.id === ticket.id ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => setSelectedTicket(ticket)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline">{categoryLabels[ticket.category] || ticket.category}</Badge>
                          <Badge className={statusColors[ticket.status]}>
                            {statusLabels[ticket.status]}
                          </Badge>
                        </div>
                        <CardTitle className="text-lg">{ticket.subject}</CardTitle>
                        <CardDescription className="mt-1">
                          <div className="flex items-center gap-2">
                            <User className="h-3 w-3" />
                            {ticket.user.name}
                          </div>
                        </CardDescription>
                      </div>
                      <div className="text-right text-sm text-muted-foreground">
                        {format(new Date(ticket.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {ticket.message}
                    </p>
                    {ticket.adminReply && (
                      <div className="mt-3 p-3 bg-muted rounded-lg">
                        <p className="text-xs font-semibold mb-1">Resposta:</p>
                        <p className="text-sm">{ticket.adminReply}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Detalhes e Resposta */}
          <div className="space-y-4">
            {selectedTicket ? (
              <Card>
                <CardHeader>
                  <CardTitle>Detalhes do Ticket</CardTitle>
                  <CardDescription>#{selectedTicket.id}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Informações do Cliente */}
                  <div className="space-y-2 p-4 bg-muted rounded-lg">
                    <h3 className="font-semibold text-sm">Cliente</h3>
                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span>{selectedTicket.user.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span>{selectedTicket.user.email}</span>
                      </div>
                      {selectedTicket.user.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <span>{selectedTicket.user.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Categoria e Status */}
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{categoryLabels[selectedTicket.category] || selectedTicket.category}</Badge>
                    <Badge className={statusColors[selectedTicket.status]}>
                      {statusLabels[selectedTicket.status]}
                    </Badge>
                  </div>

                  {/* Mensagem Original */}
                  <div>
                    <h3 className="font-semibold text-sm mb-2">Mensagem do Cliente</h3>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap bg-muted p-3 rounded-lg">
                      {selectedTicket.message}
                    </p>
                  </div>

                  {/* Resposta Admin (se houver) */}
                  {selectedTicket.adminReply && (
                    <div>
                      <h3 className="font-semibold text-sm mb-2">Resposta</h3>
                      <p className="text-sm bg-green-50 dark:bg-green-950/20 p-3 rounded-lg whitespace-pre-wrap">
                        {selectedTicket.adminReply}
                      </p>
                      {selectedTicket.repliedAt && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Respondido em {format(new Date(selectedTicket.repliedAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Formulário de Resposta */}
                  {!selectedTicket.adminReply && (
                    <div className="space-y-3">
                      <h3 className="font-semibold text-sm">Responder Ticket</h3>
                      <Textarea
                        placeholder="Digite sua resposta..."
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                        rows={6}
                      />
                      <Button
                        onClick={handleReply}
                        disabled={replying || !reply.trim()}
                        className="w-full"
                      >
                        {replying ? (
                          <>Enviando...</>
                        ) : (
                          <>
                            <Send className="h-4 w-4 mr-2" />
                            Enviar Resposta
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {/* Ações de Status */}
                  <div className="space-y-2 pt-4 border-t">
                    <h3 className="font-semibold text-sm">Alterar Status</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(selectedTicket.id, 'EM_ANDAMENTO')}
                        disabled={selectedTicket.status === 'EM_ANDAMENTO'}
                      >
                        <Clock className="h-3 w-3 mr-1" />
                        Em Andamento
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(selectedTicket.id, 'FECHADO')}
                        disabled={selectedTicket.status === 'FECHADO'}
                      >
                        <XCircle className="h-3 w-3 mr-1" />
                        Fechar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Selecione um ticket para ver detalhes</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
