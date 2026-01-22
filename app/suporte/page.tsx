'use client';
export const dynamic = 'force-dynamic'

// Força renderização dinâmica para evitar erros durante o build

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import Sidebarclient from '../sidebarclient/page';
import { Send, MessageSquare, HelpCircle, Mail, Phone, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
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

export default function SuportePage() {
    const [formData, setFormData] = useState({
        subject: '',
        category: '',
        message: '',
    });
    const [sending, setSending] = useState(false);
    const [myTickets, setMyTickets] = useState<SupportTicket[]>([]);
    const [loadingTickets, setLoadingTickets] = useState(true);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!formData.subject || !formData.category || !formData.message) {
            toast.error('Por favor, preencha todos os campos');
            return;
        }

        try {
            setSending(true);
            
            // Enviar ticket para a API
            const res = await fetch('/api/support/tickets', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    category: formData.category,
                    subject: formData.subject,
                    message: formData.message,
                }),
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Erro ao enviar mensagem');
            }
            
            toast.success('Mensagem enviada com sucesso! Entraremos em contato em breve.');
            setFormData({
                subject: '',
                category: '',
                message: '',
            });
            // Recarregar lista de tickets
            await loadMyTickets();
        } catch (error: any) {
            console.error('Erro ao enviar ticket:', error);
            toast.error(error.message || 'Erro ao enviar mensagem. Tente novamente.');
        } finally {
            setSending(false);
        }
    };

    const handleChange = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    // Carregar tickets do cliente
    useEffect(() => {
        loadMyTickets();
    }, []);

    const loadMyTickets = async () => {
        try {
            setLoadingTickets(true);
            const res = await fetch('/api/support/tickets');
            
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ error: 'Erro desconhecido' }));
                throw new Error(errorData.error || 'Erro ao carregar tickets');
            }
            
            const data = await res.json();
            setMyTickets(data.tickets || []);
        } catch (error: any) {
            console.error('Erro ao carregar tickets:', error);
            toast.error(error.message || 'Erro ao carregar tickets. Tente novamente.');
        } finally {
            setLoadingTickets(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-background">
            <ToastContainer position="top-right" autoClose={3000} />
            <Sidebarclient />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Suporte</h1>
                    <p className="text-muted-foreground">
                        Estamos aqui para ajudar. Entre em contato conosco!
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Formulário de contato */}
                    <div className="lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <MessageSquare className="h-5 w-5" />
                                    Envie sua mensagem
                                </CardTitle>
                                <CardDescription>
                                    Preencha o formulário abaixo e nossa equipe entrará em contato
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="category">Categoria</Label>
                                        <Select
                                            value={formData.category}
                                            onValueChange={(value) => handleChange('category', value)}
                                        >
                                            <SelectTrigger id="category">
                                                <SelectValue placeholder="Selecione a categoria" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="problema-tecnico">Problema Técnico</SelectItem>
                                                <SelectItem value="duvida">Dúvida</SelectItem>
                                                <SelectItem value="sugestao">Sugestão</SelectItem>
                                                <SelectItem value="reclamacao">Reclamação</SelectItem>
                                                <SelectItem value="outro">Outro</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="subject">Assunto</Label>
                                        <Input
                                            id="subject"
                                            placeholder="Digite o assunto da sua mensagem"
                                            value={formData.subject}
                                            onChange={(e) => handleChange('subject', e.target.value)}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="message">Mensagem</Label>
                                        <Textarea
                                            id="message"
                                            placeholder="Descreva sua dúvida, problema ou sugestão..."
                                            rows={8}
                                            value={formData.message}
                                            onChange={(e) => handleChange('message', e.target.value)}
                                        />
                                    </div>

                                    <Button type="submit" className="w-full" disabled={sending}>
                                        {sending ? (
                                            <>Enviando...</>
                                        ) : (
                                            <>
                                                <Send className="h-4 w-4 mr-2" />
                                                Enviar Mensagem
                                            </>
                                        )}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Informações de contato */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <HelpCircle className="h-5 w-5" />
                                    Informações
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-start gap-3">
                                    <Mail className="h-5 w-5 text-primary mt-0.5" />
                                    <div>
                                        <p className="font-semibold text-sm">Email</p>
                                        <p className="text-sm text-muted-foreground">
                                            suporte@momentounico.com.br
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <Phone className="h-5 w-5 text-primary mt-0.5" />
                                    <div>
                                        <p className="font-semibold text-sm">Telefone</p>
                                        <p className="text-sm text-muted-foreground">
                                            (11) 9999-9999
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Perguntas Frequentes</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <p className="font-semibold text-sm mb-1">
                                        Como faço para baixar minhas fotos?
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Acesse a página "Arquivos Finais" no menu lateral e clique em
                                        "Baixar" na foto desejada.
                                    </p>
                                </div>
                                <div>
                                    <p className="font-semibold text-sm mb-1">
                                        Quando receberei meus arquivos?
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Os arquivos ficam disponíveis assim que o fotógrafo concluir
                                        e enviar o trabalho.
                                    </p>
                                </div>
                                <div>
                                    <p className="font-semibold text-sm mb-1">
                                        Posso solicitar revisões?
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Sim, entre em contato conosco através deste formulário para
                                        solicitar revisões.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Meus Tickets */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Meus Tickets</CardTitle>
                                <CardDescription>
                                    Acompanhe o status das suas solicitações
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {loadingTickets ? (
                                    <div className="text-center py-8">
                                        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                                        <p className="text-sm text-muted-foreground">Carregando...</p>
                                    </div>
                                ) : myTickets.length === 0 ? (
                                    <div className="text-center py-8">
                                        <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                        <p className="text-sm text-muted-foreground">
                                            Você ainda não criou nenhum ticket
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {myTickets.map((ticket) => (
                                            <div
                                                key={ticket.id}
                                                className="p-4 border rounded-lg space-y-3"
                                            >
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <Badge variant="outline">
                                                                {categoryLabels[ticket.category] || ticket.category}
                                                            </Badge>
                                                            <Badge className={statusColors[ticket.status]}>
                                                                {statusLabels[ticket.status]}
                                                            </Badge>
                                                        </div>
                                                        <h3 className="font-semibold text-sm">{ticket.subject}</h3>
                                                        <p className="text-xs text-muted-foreground mt-1">
                                                            {format(new Date(ticket.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                                                        </p>
                                                    </div>
                                                </div>
                                                
                                                <div className="text-sm text-muted-foreground">
                                                    <p className="font-medium mb-1">Sua mensagem:</p>
                                                    <p className="whitespace-pre-wrap bg-muted p-2 rounded">
                                                        {ticket.message}
                                                    </p>
                                                </div>

                                                {ticket.adminReply && (
                                                    <div className="text-sm bg-green-50 dark:bg-green-950/20 p-3 rounded-lg border border-green-200 dark:border-green-800">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                                                            <p className="font-semibold text-green-900 dark:text-green-100">
                                                                Resposta do Suporte
                                                            </p>
                                                        </div>
                                                        <p className="text-green-800 dark:text-green-200 whitespace-pre-wrap">
                                                            {ticket.adminReply}
                                                        </p>
                                                        {ticket.repliedAt && (
                                                            <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                                                                Respondido em {format(new Date(ticket.repliedAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {!ticket.adminReply && ticket.status === 'ABERTO' && (
                                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                        <Clock className="h-4 w-4" />
                                                        <span>Aguardando resposta da equipe de suporte</span>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </main>
        </div>
    );
}
