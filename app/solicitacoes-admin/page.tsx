'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Sidebar from '../sidebar/page';
import {
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  FileText,
  User,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type ServiceRequest = {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  status: 'PENDENTE' | 'ACEITA' | 'REJEITADA';
  createdAt: Date;
  processedAt: Date | null;
  user: {
    id: number;
    name: string;
    email: string;
  };
  freelancer: {
    id: number;
    user: {
      id: number;
      name: string;
      email: string;
    };
  } | null;
  work: {
    id: number;
    title: string;
    status: string;
  } | null;
};

type Freelancer = {
  id: number;
  user: {
    id: number;
    name: string;
    email: string;
  };
};

export default function SolicitacoesAdminPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [isAcceptModalOpen, setIsAcceptModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('Todas');
  const [submitting, setSubmitting] = useState(false);

  const [acceptFormData, setAcceptFormData] = useState({
    title: '',
    location: '',
    dueDate: '',
    urgency: 'Média',
    difficulty: 'Média',
    technicalDescription: '',
    observation: '',
    freelancerId: null as number | null,
  });

  const loadRequests = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/service-requests');
      if (!res.ok) {
        throw new Error('Erro ao carregar solicitações');
      }
      const data = await res.json();
      setRequests(data.requests || []);
    } catch (error: any) {
      console.error('Erro ao carregar solicitações:', error);
      toast.error('Erro ao carregar solicitações');
    } finally {
      setLoading(false);
    }
  };

  const loadFreelancers = async () => {
    try {
      const res = await fetch('/api/freelancers');
      if (res.ok) {
        const data = await res.json();
        setFreelancers(data || []);
      }
    } catch (error) {
      console.error('Erro ao carregar freelancers:', error);
    }
  };

  useEffect(() => {
    loadRequests();
    loadFreelancers();
  }, []);

  const handleOpenAcceptModal = (request: ServiceRequest) => {
    setSelectedRequest(request);
    setAcceptFormData({
      title: request.title,
      location: request.location || '',
      dueDate: '',
      urgency: 'Média',
      difficulty: 'Média',
      technicalDescription: '',
      observation: '',
      freelancerId: null,
    });
    setIsAcceptModalOpen(true);
  };

  const handleOpenRejectModal = (request: ServiceRequest) => {
    setSelectedRequest(request);
    setIsRejectModalOpen(true);
  };

  const handleAccept = async () => {
    if (!selectedRequest) return;

    if (!acceptFormData.title.trim() || !acceptFormData.location.trim()) {
      toast.error('Título e localização são obrigatórios');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/service-requests/${selectedRequest.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'accept',
          ...acceptFormData,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao aceitar solicitação');
      }

      toast.success('Solicitação aceita e trabalho criado com sucesso!');
      setIsAcceptModalOpen(false);
      setSelectedRequest(null);
      await loadRequests();
    } catch (error: any) {
      console.error('Erro ao aceitar solicitação:', error);
      toast.error(error.message || 'Erro ao aceitar solicitação');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest) return;

    try {
      setSubmitting(true);
      const res = await fetch(`/api/service-requests/${selectedRequest.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'reject',
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao rejeitar solicitação');
      }

      toast.success('Solicitação rejeitada');
      setIsRejectModalOpen(false);
      setSelectedRequest(null);
      await loadRequests();
    } catch (error: any) {
      console.error('Erro ao rejeitar solicitação:', error);
      toast.error(error.message || 'Erro ao rejeitar solicitação');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDENTE':
        return (
          <Badge className="bg-yellow-500 hover:bg-yellow-600">
            <Clock className="h-3 w-3 mr-1" />
            Pendente
          </Badge>
        );
      case 'ACEITA':
        return (
          <Badge className="bg-green-500 hover:bg-green-600">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Aceita
          </Badge>
        );
      case 'REJEITADA':
        return (
          <Badge className="bg-red-500 hover:bg-red-600">
            <XCircle className="h-3 w-3 mr-1" />
            Rejeitada
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const filteredRequests = requests.filter((req) => {
    if (filterStatus === 'Todas') return true;
    return req.status.toLowerCase() === filterStatus.toLowerCase();
  });

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />

      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Solicitações de Serviço</h1>
              <p className="text-muted-foreground mt-1">
                Gerencie as solicitações de serviço dos clientes
              </p>
            </div>
          </div>

          {/* Filtro */}
          <Card className="border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <Label>Filtrar por Status:</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Todas">Todas</SelectItem>
                    <SelectItem value="PENDENTE">Pendentes</SelectItem>
                    <SelectItem value="ACEITA">Aceitas</SelectItem>
                    <SelectItem value="REJEITADA">Rejeitadas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader>
              <CardTitle>Todas as Solicitações</CardTitle>
              <CardDescription>
                {filteredRequests.length} solicitação(ões) encontrada(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground text-lg">
                    Nenhuma solicitação encontrada
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRequests.map((request) => (
                    <Card key={request.id} className="border-border">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-semibold text-foreground">
                                {request.title}
                              </h3>
                              {getStatusBadge(request.status)}
                            </div>

                            <div className="flex items-center gap-2 text-muted-foreground mb-3">
                              <User className="h-4 w-4" />
                              <span className="text-sm">
                                Cliente: {request.user.name} ({request.user.email})
                              </span>
                            </div>

                            {request.description && (
                              <p className="text-muted-foreground mb-3">{request.description}</p>
                            )}

                            {request.location && (
                              <div className="flex items-center gap-2 text-muted-foreground mb-3">
                                <MapPin className="h-4 w-4" />
                                <span className="text-sm">{request.location}</span>
                              </div>
                            )}

                            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                <span>
                                  Criada em:{' '}
                                  {format(new Date(request.createdAt), "dd 'de' MMMM 'às' HH:mm", {
                                    locale: ptBR,
                                  })}
                                </span>
                              </div>
                              {request.processedAt && (
                                <span>
                                  Processada em:{' '}
                                  {format(
                                    new Date(request.processedAt),
                                    "dd 'de' MMMM 'às' HH:mm",
                                    { locale: ptBR }
                                  )}
                                </span>
                              )}
                            </div>

                            {request.work && (
                              <div className="mt-3 p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                                <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                                  <CheckCircle2 className="h-4 w-4" />
                                  <span className="text-sm font-medium">
                                    Trabalho criado: {request.work.title} (Status: {request.work.status})
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>

                          {request.status === 'PENDENTE' && (
                            <div className="flex gap-2">
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleOpenAcceptModal(request)}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                Aceitar
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleOpenRejectModal(request)}
                              >
                                <XCircle className="h-4 w-4 mr-1" />
                                Rejeitar
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Modal para aceitar solicitação */}
      <Dialog open={isAcceptModalOpen} onOpenChange={setIsAcceptModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Aceitar Solicitação e Criar Trabalho</DialogTitle>
            <DialogDescription>
              Preencha as informações adicionais para criar o trabalho a partir desta solicitação.
              Os dados da solicitação já estão pré-preenchidos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                    Informações da Solicitação
                  </p>
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    <strong>Cliente:</strong> {selectedRequest?.user.name} ({selectedRequest?.user.email})
                  </p>
                  {selectedRequest?.description && (
                    <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">
                      <strong>Descrição:</strong> {selectedRequest.description}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">
                Título <span className="text-red-500">*</span>
              </Label>
              <Input
                id="title"
                value={acceptFormData.title}
                onChange={(e) =>
                  setAcceptFormData({ ...acceptFormData, title: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">
                Localização <span className="text-red-500">*</span>
              </Label>
              <Input
                id="location"
                value={acceptFormData.location}
                onChange={(e) =>
                  setAcceptFormData({ ...acceptFormData, location: e.target.value })
                }
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dueDate">Prazo de Entrega</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={acceptFormData.dueDate}
                  onChange={(e) =>
                    setAcceptFormData({ ...acceptFormData, dueDate: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="freelancer">Freelancer Responsável</Label>
                <Select
                  value={
                    acceptFormData.freelancerId === null
                      ? '0'
                      : acceptFormData.freelancerId.toString()
                  }
                  onValueChange={(v) =>
                    setAcceptFormData({
                      ...acceptFormData,
                      freelancerId: v === '0' ? null : Number(v),
                    })
                  }
                >
                  <SelectTrigger id="freelancer">
                    <SelectValue placeholder="Selecione o freelancer (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Nenhum</SelectItem>
                    {freelancers.map((f) => (
                      <SelectItem key={f.id} value={f.id.toString()}>
                        {f.user.name} ({f.user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="urgency">Urgência</Label>
                <Select
                  value={acceptFormData.urgency}
                  onValueChange={(v) =>
                    setAcceptFormData({ ...acceptFormData, urgency: v })
                  }
                >
                  <SelectTrigger id="urgency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Baixa">Baixa</SelectItem>
                    <SelectItem value="Média">Média</SelectItem>
                    <SelectItem value="Alta">Alta</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="difficulty">Dificuldade</Label>
                <Select
                  value={acceptFormData.difficulty}
                  onValueChange={(v) =>
                    setAcceptFormData({ ...acceptFormData, difficulty: v })
                  }
                >
                  <SelectTrigger id="difficulty">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fácil">Fácil</SelectItem>
                    <SelectItem value="Média">Média</SelectItem>
                    <SelectItem value="Difícil">Difícil</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="technicalDescription">Descrição Técnica</Label>
              <Textarea
                id="technicalDescription"
                placeholder="Informações técnicas para o freelancer..."
                value={acceptFormData.technicalDescription}
                onChange={(e) =>
                  setAcceptFormData({
                    ...acceptFormData,
                    technicalDescription: e.target.value,
                  })
                }
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="observation">Observações Internas</Label>
              <Textarea
                id="observation"
                placeholder="Observações adicionais (não visíveis para o freelancer)"
                value={acceptFormData.observation}
                onChange={(e) =>
                  setAcceptFormData({ ...acceptFormData, observation: e.target.value })
                }
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsAcceptModalOpen(false);
                  setSelectedRequest(null);
                }}
              >
                Cancelar
              </Button>
              <Button onClick={handleAccept} disabled={submitting}>
                {submitting ? 'Criando Trabalho...' : 'Aceitar e Criar Trabalho'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal para rejeitar solicitação */}
      <Dialog open={isRejectModalOpen} onOpenChange={setIsRejectModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar Solicitação</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja rejeitar esta solicitação? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-4">
              <div className="p-4 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
                <p className="text-sm font-medium text-red-900 dark:text-red-100">
                  Solicitação: {selectedRequest.title}
                </p>
                <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                  Cliente: {selectedRequest.user.name}
                </p>
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsRejectModalOpen(false);
                    setSelectedRequest(null);
                  }}
                >
                  Cancelar
                </Button>
                <Button variant="destructive" onClick={handleReject} disabled={submitting}>
                  {submitting ? 'Rejeitando...' : 'Confirmar Rejeição'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
