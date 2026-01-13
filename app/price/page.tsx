"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid } from "recharts"
import Sidebar from "@/app/sidebar/page"
import { TrendingUp, DollarSign, CheckCircle, Clock } from 'lucide-react'

// Dados para Novos Clientes (Primeiro Negócio)
const novosClientesData = [
  { month: "Jan", value: 8 },
  { month: "Fev", value: 12 },
  { month: "Mar", value: 15 },
  { month: "Abr", value: 10 },
  { month: "Mai", value: 18 },
  { month: "Jun", value: 22 }
]

// Dados para Clientes a Pagar (Pendente)
const clientesPagarData = [
  { month: "Jan", value: 5 },
  { month: "Fev", value: 8 },
  { month: "Mar", value: 6 },
  { month: "Abr", value: 9 },
  { month: "Mai", value: 7 },
  { month: "Jun", value: 11 }
]

// Dados para Faturas Pagas (Concluído)
const faturasPagasData = [
  { month: "Jan", value: 45 },
  { month: "Fev", value: 52 },
  { month: "Mar", value: 58 },
  { month: "Abr", value: 63 },
  { month: "Mai", value: 68 },
  { month: "Jun", value: 72 }
]

// Dados para Em Andamento
const emAndamentoData = [
  { month: "Jan", value: 24 },
  { month: "Fev", value: 28 },
  { month: "Mar", value: 32 },
  { month: "Abr", value: 35 },
  { month: "Mai", value: 38 },
  { month: "Jun", value: 42 }
]

export default function PricePage() {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <h1 className="text-3xl font-bold text-foreground text-center">Cotação e Melhoria</h1>
          
          <div className="grid gap-6">
            {/* Novos Clientes (Primeiro Negócio) */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Novos Clientes (Primeiro Negócio)</CardTitle>
                <CardDescription>Clientes que realizaram seu primeiro negócio</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col lg:flex-row gap-6 items-center">
                  <div className="flex-1 w-full lg:w-2/3">
                    <ChartContainer
                      config={{
                        value: {
                          label: "Novos Clientes",
                          color: "hsl(var(--primary))"
                        }
                      }}
                      className="h-[250px] min-w-0 min-h-[250px]"
                    >
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                        <BarChart data={novosClientesData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="month" 
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={12}
                          />
                          <YAxis 
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={12}
                          />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar 
                            dataKey="value" 
                            fill="hsl(var(--primary))"
                            radius={[8, 8, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>
                  <div className="flex-1 w-full lg:w-1/3 space-y-4">
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/10 border border-primary/20">
                      <TrendingUp className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">Total de Novos Clientes</p>
                        <p className="text-2xl font-bold text-foreground">85</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground">Últimos 6 meses</p>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>• Janeiro: 8 clientes</p>
                        <p>• Fevereiro: 12 clientes</p>
                        <p>• Março: 15 clientes</p>
                        <p>• Abril: 10 clientes</p>
                        <p>• Maio: 18 clientes</p>
                        <p>• Junho: 22 clientes</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Clientes a Pagar (Pendente) */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Clientes a Pagar (Pendente)</CardTitle>
                <CardDescription>Pagamentos pendentes de clientes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col lg:flex-row gap-6 items-center">
                  <div className="flex-1 w-full lg:w-2/3">
                    <ChartContainer
                      config={{
                        value: {
                          label: "Pendentes",
                          color: "hsl(var(--chart-5))"
                        }
                      }}
                      className="h-[250px] min-w-0 min-h-[250px]"
                    >
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                        <BarChart data={clientesPagarData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="month" 
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={12}
                          />
                          <YAxis 
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={12}
                          />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar 
                            dataKey="value" 
                            fill="hsl(var(--chart-5))"
                            radius={[8, 8, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>
                  <div className="flex-1 w-full lg:w-1/3 space-y-4">
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-chart-5/10 border border-chart-5/20">
                      <Clock className="h-5 w-5 text-chart-5" />
                      <div>
                        <p className="text-sm text-muted-foreground">Total Pendente</p>
                        <p className="text-2xl font-bold text-foreground">46</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground">Últimos 6 meses</p>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>• Janeiro: 5 pendentes</p>
                        <p>• Fevereiro: 8 pendentes</p>
                        <p>• Março: 6 pendentes</p>
                        <p>• Abril: 9 pendentes</p>
                        <p>• Maio: 7 pendentes</p>
                        <p>• Junho: 11 pendentes</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Faturas Pagas (Concluído) */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Faturas Pagas (Concluído)</CardTitle>
                <CardDescription>Faturas que foram pagas e concluídas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col lg:flex-row gap-6 items-center">
                  <div className="flex-1 w-full lg:w-2/3">
                    <ChartContainer
                      config={{
                        value: {
                          label: "Concluídas",
                          color: "hsl(var(--chart-4))"
                        }
                      }}
                      className="h-[250px] min-w-0 min-h-[250px]"
                    >
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                        <BarChart data={faturasPagasData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="month" 
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={12}
                          />
                          <YAxis 
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={12}
                          />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar 
                            dataKey="value" 
                            fill="hsl(var(--chart-4))"
                            radius={[8, 8, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>
                  <div className="flex-1 w-full lg:w-1/3 space-y-4">
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-chart-4/10 border border-chart-4/20">
                      <CheckCircle className="h-5 w-5 text-chart-4" />
                      <div>
                        <p className="text-sm text-muted-foreground">Total Concluídas</p>
                        <p className="text-2xl font-bold text-foreground">358</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground">Últimos 6 meses</p>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>• Janeiro: 45 faturas</p>
                        <p>• Fevereiro: 52 faturas</p>
                        <p>• Março: 58 faturas</p>
                        <p>• Abril: 63 faturas</p>
                        <p>• Maio: 68 faturas</p>
                        <p>• Junho: 72 faturas</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Em Andamento */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Em Andamento</CardTitle>
                <CardDescription>Processos e faturas em andamento</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col lg:flex-row gap-6 items-center">
                  <div className="flex-1 w-full lg:w-2/3">
                    <ChartContainer
                      config={{
                        value: {
                          label: "Em Andamento",
                          color: "hsl(var(--accent))"
                        }
                      }}
                      className="h-[250px] min-w-0 min-h-[250px]"
                    >
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                        <BarChart data={emAndamentoData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="month" 
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={12}
                          />
                          <YAxis 
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={12}
                          />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar 
                            dataKey="value" 
                            fill="hsl(var(--accent))"
                            radius={[8, 8, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>
                  <div className="flex-1 w-full lg:w-1/3 space-y-4">
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-accent/10 border border-accent/20">
                      <DollarSign className="h-5 w-5 text-accent" />
                      <div>
                        <p className="text-sm text-muted-foreground">Total em Andamento</p>
                        <p className="text-2xl font-bold text-foreground">199</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground">Últimos 6 meses</p>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>• Janeiro: 24 processos</p>
                        <p>• Fevereiro: 28 processos</p>
                        <p>• Março: 32 processos</p>
                        <p>• Abril: 35 processos</p>
                        <p>• Maio: 38 processos</p>
                        <p>• Junho: 42 processos</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}

