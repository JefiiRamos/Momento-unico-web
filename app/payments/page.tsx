'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import Sidebar from "@/app/sidebar/page"
import { DollarSign, Search, Eye, Edit, TrendingUp, Calendar, CreditCard, Users, Plus } from 'lucide-react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale/pt-BR'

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
  pendente: { label: "Pendente", className: "bg-amber-500/10 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-400" },
  "em andamento": { label: "Em Andamento", className: "bg-blue-500/10 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-400" },
  concluida: { label: "Concluída", className: "bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400" },
  pago: { label: "Pago", className: "bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400" },
  cancelado: { label: "Cancelado", className: "bg-red-500/10 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-400" },
}

const methodConfig = {
  'pix': { label: 'PIX', icon: '💳' },
  'cartao': { label: 'Cartão', icon: '💳' },
  'boleto': { label: 'Boleto', icon: '📄' },
  'transferencia': { label: 'Transferência', icon: '🏦' },
  'dinheiro': { label: 'Dinheiro', icon: '💵' },
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  
  // Lista de clientes/usuários
  const [clients, setClients] = useState<Array<{ id: number; name: string; email: string }>>([])
  
  // Filtros
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [methodFilter, setMethodFilter] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState('')

  // Estados de edição
  const [editingStatus, setEditingStatus] = useState('')
  const [editingMethod, setEditingMethod] = useState('')
  const [editingAmount, setEditingAmount] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Estados de criação
  const [newUserId, setNewUserId] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [newMethod, setNewMethod] = useState('')
  const [newStatus, setNewStatus] = useState('pendente')
  const [isCreating, setIsCreating] = useState(false)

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
        toast.error('Erro ao carregar pagamentos')
      } finally {
        setIsLoading(false)
      }
    }

    const fetchClients = async () => {
      try {
        const response = await fetch('/api/clients')
        if (!response.ok) {
          throw new Error('Falha ao buscar clientes')
        }
        const data = await response.json()
        setClients(data.map((c: any) => ({ id: c.id, name: c.name, email: c.email })))
      } catch (error) {
        console.error(error)
        toast.error('Erro ao carregar clientes')
      }
    }

    fetchPayments()
    fetchClients()
  }, [])

  // Filtrar pagamentos
  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const matchesSearch = 
        !searchQuery ||
        payment.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        payment.user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        payment.id.toString().includes(searchQuery)

      const matchesStatus = 
        statusFilter === 'all' || 
        payment.status.toLowerCase() === statusFilter.toLowerCase()

      const matchesMethod = 
        methodFilter === 'all' || 
        payment.method.toLowerCase() === methodFilter.toLowerCase()

      const matchesDate = 
        !dateFilter ||
        format(new Date(payment.createdAt), 'yyyy-MM-dd') === dateFilter

      return matchesSearch && matchesStatus && matchesMethod && matchesDate
    })
  }, [payments, searchQuery, statusFilter, methodFilter, dateFilter])

  // Calcular estatísticas
  const stats = useMemo(() => {
    const total = filteredPayments.length
    const totalValue = filteredPayments.reduce((sum, p) => sum + p.amount, 0)
    const paidCount = filteredPayments.filter(p => p.status.toLowerCase() === 'pago' || p.status.toLowerCase() === 'concluida').length
    const paidValue = filteredPayments
      .filter(p => p.status.toLowerCase() === 'pago' || p.status.toLowerCase() === 'concluida')
      .reduce((sum, p) => sum + p.amount, 0)
    const pendingCount = filteredPayments.filter(p => p.status.toLowerCase() === 'pendente' || p.status.toLowerCase() === 'em andamento').length

    return {
      total,
      totalValue,
      paidCount,
      paidValue,
      pendingCount,
    }
  }, [filteredPayments])

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)

  const formatDate = (dateString: string) => 
    format(new Date(dateString), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })

  const handleViewPayment = (payment: Payment) => {
    setSelectedPayment(payment)
    setIsModalOpen(true)
  }

  const handleEditPayment = (payment: Payment) => {
    setSelectedPayment(payment)
    setEditingStatus(payment.status)
    setEditingMethod(payment.method)
    setEditingAmount(payment.amount.toString())
    setIsEditModalOpen(true)
  }

  const handleSaveEdit = async () => {
    if (!selectedPayment) return

    try {
      setIsSaving(true)
      const res = await fetch(`/api/payments/${selectedPayment.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: editingStatus,
          method: editingMethod,
          amount: editingAmount,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data?.error || 'Erro ao atualizar pagamento')
      }

      const updatedPayment = await res.json()
      
      setPayments((prev) =>
        prev.map((p) => (p.id === updatedPayment.id ? updatedPayment : p))
      )
      
      toast.success('Pagamento atualizado com sucesso!')
      setIsEditModalOpen(false)
      setSelectedPayment(null)
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || 'Erro ao atualizar pagamento')
    } finally {
      setIsSaving(false)
    }
  }

  const handleOpenCreateModal = () => {
    setNewUserId('')
    setNewAmount('')
    setNewMethod('')
    setNewStatus('pendente')
    setIsCreateModalOpen(true)
  }

  const handleCreatePayment = async () => {
    if (!newUserId || !newAmount || !newMethod || !newStatus) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      setIsCreating(true)
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: parseInt(newUserId),
          amount: parseFloat(newAmount),
          method: newMethod,
          status: newStatus,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data?.error || 'Erro ao criar pagamento')
      }

      const newPayment = await res.json()
      
      setPayments((prev) => [newPayment, ...prev])
      
      toast.success('Pagamento criado com sucesso!')
      setIsCreateModalOpen(false)
      setNewUserId('')
      setNewAmount('')
      setNewMethod('')
      setNewStatus('pendente')
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || 'Erro ao criar pagamento')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <ToastContainer position="top-right" autoClose={3000} />
          
          <h1 className="text-3xl font-bold text-foreground text-center">Pagamentos</h1>

          {/* Cards de Estatísticas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Pagamentos</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(stats.totalValue)} no total
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pagamentos Recebidos</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600">{stats.paidCount}</div>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(stats.paidValue)} recebidos
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pagamentos Pendentes</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">{stats.pendingCount}</div>
                <p className="text-xs text-muted-foreground">
                  Aguardando processamento
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(stats.totalValue)}</div>
                <p className="text-xs text-muted-foreground">
                  Soma de todos os pagamentos
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Filtros e Botão de Criar */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Filtros</CardTitle>
                  <CardDescription>Filtre os pagamentos conforme necessário</CardDescription>
                </div>
                <Button onClick={handleOpenCreateModal}>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Pagamento
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome, email ou ID..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Status</SelectItem>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="em andamento">Em Andamento</SelectItem>
                    <SelectItem value="pago">Pago</SelectItem>
                    <SelectItem value="concluida">Concluída</SelectItem>
                    <SelectItem value="cancelado">Cancelado</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={methodFilter} onValueChange={setMethodFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Método" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Métodos</SelectItem>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="cartao">Cartão</SelectItem>
                    <SelectItem value="boleto">Boleto</SelectItem>
                    <SelectItem value="transferencia">Transferência</SelectItem>
                    <SelectItem value="dinheiro">Dinheiro</SelectItem>
                  </SelectContent>
                </Select>

                <Input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  placeholder="Data"
                />
              </div>
            </CardContent>
          </Card>

          {/* Tabela de Pagamentos */}
          <Card>
            <CardHeader>
              <CardTitle>Lista de Pagamentos</CardTitle>
              <CardDescription>
                {filteredPayments.length} pagamento(s) encontrado(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-center text-muted-foreground py-8">Carregando pagamentos...</p>
              ) : filteredPayments.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Nenhum pagamento encontrado.
                </p>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Método</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPayments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell className="font-medium">{payment.id}</TableCell>
                          <TableCell>{payment.user.name}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {payment.user.email}
                          </TableCell>
                          <TableCell className="font-semibold">
                            {formatCurrency(payment.amount)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span>
                                {methodConfig[payment.method.toLowerCase() as keyof typeof methodConfig]?.icon || '💳'}
                              </span>
                              <span>
                                {methodConfig[payment.method.toLowerCase() as keyof typeof methodConfig]?.label || payment.method}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={statusConfig[payment.status.toLowerCase() as keyof typeof statusConfig]?.className || ''}
                            >
                              {statusConfig[payment.status.toLowerCase() as keyof typeof statusConfig]?.label || payment.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {format(new Date(payment.createdAt), 'dd/MM/yyyy', { locale: ptBR })}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleViewPayment(payment)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditPayment(payment)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Modal de Visualização */}
          {selectedPayment && (
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Detalhes do Pagamento #{selectedPayment.id}</DialogTitle>
                  <DialogDescription>
                    Informações completas do pagamento
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Cliente</Label>
                      <p className="font-medium">{selectedPayment.user.name}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Email</Label>
                      <p className="font-medium">{selectedPayment.user.email}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Valor</Label>
                      <p className="font-medium text-lg">{formatCurrency(selectedPayment.amount)}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Método</Label>
                      <p className="font-medium">
                        {methodConfig[selectedPayment.method.toLowerCase() as keyof typeof methodConfig]?.label || selectedPayment.method}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Status</Label>
                      <div className="mt-1">
                        <Badge
                          variant="outline"
                          className={statusConfig[selectedPayment.status.toLowerCase() as keyof typeof statusConfig]?.className || ''}
                        >
                          {statusConfig[selectedPayment.status.toLowerCase() as keyof typeof statusConfig]?.label || selectedPayment.status}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Data</Label>
                      <p className="font-medium">{formatDate(selectedPayment.createdAt)}</p>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                    Fechar
                  </Button>
                  <Button onClick={() => {
                    setIsModalOpen(false)
                    handleEditPayment(selectedPayment)
                  }}>
                    Editar
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}

          {/* Modal de Edição */}
          {selectedPayment && (
            <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Editar Pagamento #{selectedPayment.id}</DialogTitle>
                  <DialogDescription>
                    Atualize as informações do pagamento
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Status *</Label>
                    <Select value={editingStatus} onValueChange={setEditingStatus}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pendente">Pendente</SelectItem>
                        <SelectItem value="em andamento">Em Andamento</SelectItem>
                        <SelectItem value="pago">Pago</SelectItem>
                        <SelectItem value="concluida">Concluída</SelectItem>
                        <SelectItem value="cancelado">Cancelado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Método de Pagamento *</Label>
                    <Select value={editingMethod} onValueChange={setEditingMethod}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pix">PIX</SelectItem>
                        <SelectItem value="cartao">Cartão</SelectItem>
                        <SelectItem value="boleto">Boleto</SelectItem>
                        <SelectItem value="transferencia">Transferência</SelectItem>
                        <SelectItem value="dinheiro">Dinheiro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Valor *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={editingAmount}
                      onChange={(e) => setEditingAmount(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setIsEditModalOpen(false)}
                    disabled={isSaving}
                  >
                    Cancelar
                  </Button>
                  <Button onClick={handleSaveEdit} disabled={isSaving}>
                    {isSaving ? 'Salvando...' : 'Salvar Alterações'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}

          {/* Modal de Criação */}
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Novo Pagamento</DialogTitle>
                <DialogDescription>
                  Registre um novo pagamento no sistema
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Cliente *</Label>
                  <Select value={newUserId} onValueChange={setNewUserId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                          Carregando clientes...
                        </div>
                      ) : (
                        clients.map((client) => (
                          <SelectItem key={client.id} value={client.id.toString()}>
                            {client.name} ({client.email})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Valor *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Método de Pagamento *</Label>
                  <Select value={newMethod} onValueChange={setNewMethod}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o método" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pix">PIX</SelectItem>
                      <SelectItem value="cartao">Cartão</SelectItem>
                      <SelectItem value="boleto">Boleto</SelectItem>
                      <SelectItem value="transferencia">Transferência</SelectItem>
                      <SelectItem value="dinheiro">Dinheiro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Status *</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendente">Pendente</SelectItem>
                      <SelectItem value="em andamento">Em Andamento</SelectItem>
                      <SelectItem value="pago">Pago</SelectItem>
                      <SelectItem value="concluida">Concluída</SelectItem>
                      <SelectItem value="cancelado">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setIsCreateModalOpen(false)}
                  disabled={isCreating}
                >
                  Cancelar
                </Button>
                <Button onClick={handleCreatePayment} disabled={isCreating}>
                  {isCreating ? 'Criando...' : 'Criar Pagamento'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </main>
      </div>
    </div>
  )
}
