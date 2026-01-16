"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import Sidebar from "@/app/sidebar/page"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react'
import { format, getYear } from 'date-fns'
import { ptBR } from 'date-fns/locale/pt-BR'

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

const months = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
]

export default function AgendasPage() {
  const [currentDate, setCurrentDate] = useState(new Date(2025, 0, 1))
  const currentYear = getYear(currentDate)
  const currentMonth = currentDate.getMonth()

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const goToYear = (year: number) => {
    setCurrentDate(new Date(year, 0, 1))
  }

  const canGoTo2026 = currentYear === 2025

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <div className="flex items-center justify-center">
            <h1 className="text-3xl font-bold text-foreground text-center">Agendas</h1>
          </div>
          
          <Card className="border-border">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Calendário {currentYear}</CardTitle>
                  <CardDescription>
                    Visualize e gerencie suas agendas mensais
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToYear(2025)}
                    className={currentYear === 2025 ? "bg-primary text-primary-foreground" : ""}
                  >
                    2025
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToYear(2026)}
                    className={currentYear === 2026 ? "bg-primary text-primary-foreground" : ""}
                  >
                    2026
                    {canGoTo2026 && (
                      <ChevronRight className="ml-1 h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Navegação de Mês */}
                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={goToPreviousMonth}
                    disabled={currentYear === 2025 && currentMonth === 0}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  
                  <div className="text-center">
                    <h2 className="text-2xl font-semibold text-foreground">
                      {format(currentDate, "MMMM 'de' yyyy", { locale: ptBR })}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {months[currentMonth]} de {currentYear}
                    </p>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={goToNextMonth}
                    disabled={currentYear === 2026 && currentMonth === 11}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                {/* Calendário */}
                <div className="flex justify-center">
                  <Calendar
                    mode="single"
                    selected={currentDate}
                    onSelect={(date) => date && setCurrentDate(date)}
                    month={currentDate}
                    onMonthChange={setCurrentDate}
                    className="rounded-md border border-border"
                    disabled={(date) => {
                      const year = getYear(date)
                      return year < 2025 || year > 2026
                    }}
                  />
                </div>

                {/* Indicador de Navegação para 2026 */}
                {canGoTo2026 && (
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground pt-4 border-t border-border">
                    <span>Navegue para ver o calendário de 2026</span>
                    <ChevronRight className="h-4 w-4 animate-pulse" />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Lista de Meses */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Navegação Rápida</CardTitle>
              <CardDescription>Selecione um mês para visualizar</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {months.map((month, index) => {
                  const monthDate = new Date(2025, index, 1)
                  const isCurrentMonth = currentYear === 2025 && currentMonth === index
                  
                  return (
                    <Button
                      key={`2025-${index}`}
                      variant={isCurrentMonth ? "default" : "outline"}
                      className="h-auto py-3 flex flex-col items-center gap-1"
                      onClick={() => setCurrentDate(monthDate)}
                    >
                      <span className="text-xs text-muted-foreground">2025</span>
                      <span className="font-medium">{month}</span>
                    </Button>
                  )
                })}
                {months.map((month, index) => {
                  const monthDate = new Date(2026, index, 1)
                  const isCurrentMonth = currentYear === 2026 && currentMonth === index
                  
                  return (
                    <Button
                      key={`2026-${index}`}
                      variant={isCurrentMonth ? "default" : "outline"}
                      className="h-auto py-3 flex flex-col items-center gap-1 relative"
                      onClick={() => setCurrentDate(monthDate)}
                    >
                      <span className="text-xs text-muted-foreground">2026</span>
                      <span className="font-medium">{month}</span>
                      {index === 0 && (
                        <ChevronRight className="absolute -right-2 h-4 w-4 text-primary" />
                      )}
                    </Button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}

