"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import Sidebar from "@/app/sidebar/page"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Briefcase, User, AlertCircle, Target } from 'lucide-react'
import { format, getYear, isSameDay, parse } from 'date-fns'
import { ptBR } from 'date-fns/locale/pt-BR'

const months = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
]

interface Work {
  id: string
  title: string
  client: string
  dueDate: string
  status: string
  urgency?: string
  difficulty?: string
}

export default function AgendasPage() {
  const [currentDate, setCurrentDate] = useState(new Date(2025, 0, 1))
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [works, setWorks] = useState<Work[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const currentYear = getYear(currentDate)
  const currentMonth = currentDate.getMonth()

  // Carregar trabalhos
  useEffect(() => {
    const loadWorks = async () => {
      try {
        setLoading(true)
        const res = await fetch('/api/works')
        if (!res.ok) {
          console.error('Erro ao carregar trabalhos')
          return
        }
        const data = await res.json()
        const normalized = data.map((w: any) => ({
          id: w.id.toString(),
          title: w.title,
          client: w.client,
          dueDate: w.dueDate,
          status: w.status,
          urgency: w.urgency,
          difficulty: w.difficulty,
        }))
        setWorks(normalized)
      } catch (err) {
        console.error('Erro ao carregar trabalhos:', err)
      } finally {
        setLoading(false)
      }
    }
    loadWorks()
  }, [])

  // Converter data DD/MM/YYYY ou ISO para Date
  const parseWorkDate = (dateStr: string): Date | null => {
    if (!dateStr || typeof dateStr !== 'string') return null
    try {
      // Tenta formato DD/MM/YYYY
      const parts = dateStr.split('/')
      if (parts.length === 3) {
        const day = parseInt(parts[0], 10)
        const month = parseInt(parts[1], 10) - 1
        const year = parseInt(parts[2], 10)
        if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
          return new Date(year, month, day)
        }
      }
      // Tenta formato ISO (YYYY-MM-DD)
      const isoParts = dateStr.split('-')
      if (isoParts.length === 3) {
        const year = parseInt(isoParts[0], 10)
        const month = parseInt(isoParts[1], 10) - 1
        const day = parseInt(isoParts[2], 10)
        if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
          return new Date(year, month, day)
        }
      }
      // Fallback: tenta parse direto
      const fallbackDate = new Date(dateStr)
      if (!isNaN(fallbackDate.getTime())) {
        return fallbackDate
      }
      return null
    } catch {
      return null
    }
  }

  // Obter datas com trabalhos
  const workDates = useMemo(() => {
    const dates = new Set<string>()
    works.forEach(work => {
      const date = parseWorkDate(work.dueDate)
      if (date) {
        const dateKey = format(date, 'yyyy-MM-dd')
        dates.add(dateKey)
      }
    })
    return dates
  }, [works])

  // Obter trabalhos de uma data específica
  const getWorksForDate = (date: Date): Work[] => {
    return works.filter(work => {
      const workDate = parseWorkDate(work.dueDate)
      return workDate && isSameDay(workDate, date)
    })
  }

  // Handler para selecionar data
  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setCurrentDate(date)
      setSelectedDate(date)
      setIsDialogOpen(true)
    }
  }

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
                    onSelect={handleDateSelect}
                    month={currentDate}
                    onMonthChange={setCurrentDate}
                    className="rounded-md border border-border"
                    disabled={(date) => {
                      const year = getYear(date)
                      return year < 2025 || year > 2026
                    }}
                    modifiers={{
                      hasWork: (date) => workDates.has(format(date, 'yyyy-MM-dd'))
                    }}
                  />
                </div>

                {workDates.size > 0 && (
                  <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-2">
                    <div className="w-2 h-2 rounded-full bg-primary"></div>
                    <span>Datas com trabalhos</span>
                  </div>
                )}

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

          {/* Modal de Trabalhos da Data */}
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  Trabalhos de {selectedDate && format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                </DialogTitle>
                <DialogDescription>
                  {selectedDate && getWorksForDate(selectedDate).length > 0 
                    ? `${getWorksForDate(selectedDate).length} trabalho(s) encontrado(s) para esta data`
                    : 'Nenhum trabalho encontrado para esta data'}
                </DialogDescription>
              </DialogHeader>
              
              {selectedDate && (
                <div className="space-y-4 mt-4">
                  {getWorksForDate(selectedDate).length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Nenhum trabalho encontrado para esta data</p>
                    </div>
                  ) : (
                    getWorksForDate(selectedDate).map((work) => {
                      const getStatusColor = (status: string) => {
                        const statusLower = status.toLowerCase()
                        if (statusLower === 'concluída' || statusLower === 'concluida') {
                          return 'bg-emerald-500/10 text-emerald-700 border-emerald-200'
                        }
                        if (statusLower === 'em andamento' || statusLower === 'emandamento') {
                          return 'bg-blue-500/10 text-blue-700 border-blue-200'
                        }
                        if (statusLower === 'pendente') {
                          return 'bg-amber-500/10 text-amber-700 border-amber-200'
                        }
                        return 'bg-slate-500/10 text-slate-700 border-slate-200'
                      }

                      const getUrgencyColor = (urgency?: string) => {
                        if (urgency === 'Alta') return 'bg-red-500/10 text-red-700 border-red-200'
                        if (urgency === 'Média') return 'bg-orange-500/10 text-orange-700 border-orange-200'
                        return 'bg-green-500/10 text-green-700 border-green-200'
                      }

                      const getDifficultyColor = (difficulty?: string) => {
                        if (difficulty === 'Difícil' || difficulty === 'Alta') return 'bg-red-500/10 text-red-700 border-red-200'
                        if (difficulty === 'Média') return 'bg-orange-500/10 text-orange-700 border-orange-200'
                        return 'bg-green-500/10 text-green-700 border-green-200'
                      }

                      return (
                        <Card key={work.id} className="border">
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between gap-4">
                              <CardTitle className="text-lg">{work.title}</CardTitle>
                              <Badge variant="outline" className={`${getStatusColor(work.status)}`}>
                                {work.status}
                              </Badge>
                            </div>
                            <CardDescription className="flex items-center gap-2 mt-2">
                              <User className="h-4 w-4" />
                              {work.client}
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <div className="flex flex-wrap gap-2">
                              {work.urgency && (
                                <Badge variant="outline" className={`${getUrgencyColor(work.urgency)}`}>
                                  <AlertCircle className="h-3 w-3 mr-1.5" />
                                  Urgência: {work.urgency}
                                </Badge>
                              )}
                              {work.difficulty && (
                                <Badge variant="outline" className={`${getDifficultyColor(work.difficulty)}`}>
                                  <Target className="h-3 w-3 mr-1.5" />
                                  Dificuldade: {work.difficulty}
                                </Badge>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })
                  )}
                </div>
              )}
            </DialogContent>
          </Dialog>
        </main>
      </div>
    </div>
  )
}

