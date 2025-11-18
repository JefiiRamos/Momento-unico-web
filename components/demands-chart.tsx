"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

const data = [
  { month: "Jan", pendente: 12, andamento: 24, concluida: 45 },
  { month: "Fev", pendente: 15, andamento: 28, concluida: 52 },
  { month: "Mar", pendente: 18, andamento: 32, concluida: 58 },
  { month: "Abr", pendente: 14, andamento: 35, concluida: 63 },
  { month: "Mai", pendente: 16, andamento: 38, concluida: 68 },
  { month: "Jun", pendente: 20, andamento: 42, concluida: 72 }
]

export function DemandsChart() {
  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle>Status das Demandas</CardTitle>
        <CardDescription>Visão geral dos últimos 6 meses</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            pendente: {
              label: "Pendente",
              color: "hsl(var(--chart-5))"
            },
            andamento: {
              label: "Em Andamento",
              color: "hsl(var(--primary))"
            },
            concluida: {
              label: "Concluída",
              color: "hsl(var(--chart-4))"
            }
          }}
          className="h-[300px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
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
              <Area 
                type="monotone" 
                dataKey="concluida" 
                stackId="1"
                stroke="hsl(var(--chart-4))" 
                fill="hsl(var(--chart-4))"
                fillOpacity={0.6}
              />
              <Area 
                type="monotone" 
                dataKey="andamento" 
                stackId="1"
                stroke="hsl(var(--primary))" 
                fill="hsl(var(--primary))"
                fillOpacity={0.6}
              />
              <Area 
                type="monotone" 
                dataKey="pendente" 
                stackId="1"
                stroke="hsl(var(--chart-5))" 
                fill="hsl(var(--chart-5))"
                fillOpacity={0.6}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
