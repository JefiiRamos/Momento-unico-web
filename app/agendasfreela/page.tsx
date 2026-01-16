'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import Sidebarfreela from '../sidebarfreela/page';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Filter, X } from 'lucide-react';
import { format, getYear, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

function AgendasFreelaContent() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
    const [agendas, setAgendas] = useState<any[]>([]);
    const [filterStatus, setFilterStatus] = useState<string>('Todas');
    const [filterTitle, setFilterTitle] = useState<string>('');
    const [loading, setLoading] = useState(true);

    const loadAgendas = async () => {
        try {
            setLoading(true);
            const startDate = startOfMonth(currentDate).toISOString();
            const endDate = endOfMonth(currentDate).toISOString();
            
            const response = await fetch(`/api/agendas?startDate=${startDate}&endDate=${endDate}&status=${filterStatus}&title=${filterTitle}`);
            
            if (response.ok) {
                const data = await response.json();
                setAgendas(data);
            }
        } catch (error) {
            console.error('Erro ao carregar agendas:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (status === 'loading') return;
        if (status === 'unauthenticated' || !session) {
            // Aguarda um pouco antes de redirecionar para dar tempo da sessão ser criada após login
            const timeoutId = setTimeout(async () => {
                // Tenta buscar a sessão diretamente antes de redirecionar
                try {
                    const sessionRes = await fetch('/api/auth/session', {
                        credentials: 'include',
                        cache: 'no-store',
                    });
                    
                    if (sessionRes.ok) {
                        const sessionData = await sessionRes.json();
                        // Se encontrou sessão, não redireciona
                        if (sessionData?.user) {
                            return;
                        }
                    }
                } catch (error) {
                    console.warn('Erro ao verificar sessão:', error);
                }
                
                // Só redireciona se realmente não houver sessão após todas as tentativas
                router.push('/sigin');
            }, 3000);
            
            return () => clearTimeout(timeoutId);
        }

        loadAgendas();
    }, [status, session, router, currentDate, filterStatus, filterTitle]);

    const goToPreviousMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const goToNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const filteredAgendas = agendas.filter((agenda) => {
        const date = new Date(agenda.date);
        if (selectedDate) {
            return format(date, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
        }
        return true;
    });

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebarfreela />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Minha Agenda</h1>
                        <p className="text-muted-foreground">Visualize e gerencie seus compromissos</p>
                    </div>
                </div>

                {/* Filtros */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Filter className="h-5 w-5" />
                            Filtros
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Buscar por título</label>
                                <Input
                                    placeholder="Digite o título..."
                                    value={filterTitle}
                                    onChange={(e) => setFilterTitle(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Status</label>
                                <Select value={filterStatus} onValueChange={setFilterStatus}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione o status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Todas">Todas</SelectItem>
                                        <SelectItem value="Pendente">Pendente</SelectItem>
                                        <SelectItem value="Confirmado">Confirmado</SelectItem>
                                        <SelectItem value="Concluído">Concluído</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-end">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setFilterTitle('');
                                        setFilterStatus('Todas');
                                        setSelectedDate(undefined);
                                    }}
                                    className="w-full"
                                >
                                    <X className="h-4 w-4 mr-2" />
                                    Limpar Filtros
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Calendário */}
                    <div className="lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle>Calendário</CardTitle>
                                        <CardDescription>
                                            {format(currentDate, "MMMM 'de' yyyy", { locale: ptBR })}
                                        </CardDescription>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={goToPreviousMonth}
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={goToNextMonth}
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <Calendar
                                    mode="single"
                                    selected={selectedDate}
                                    onSelect={setSelectedDate}
                                    month={currentDate}
                                    onMonthChange={setCurrentDate}
                                    className="rounded-md border border-border"
                                />
                            </CardContent>
                        </Card>
                    </div>

                    {/* Lista de Agendas */}
                    <div className="lg:col-span-1">
                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    {selectedDate
                                        ? `Agendas - ${format(selectedDate, 'dd/MM/yyyy', { locale: ptBR })}`
                                        : 'Próximas Agendas'}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {loading ? (
                                    <div className="flex justify-center py-8">
                                        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                                    </div>
                                ) : filteredAgendas.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                        <p>Nenhuma agenda encontrada</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {filteredAgendas.map((agenda) => (
                                            <div
                                                key={agenda.id}
                                                className="p-4 border border-border rounded-lg space-y-2 hover:bg-accent/50 transition-colors"
                                            >
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <h3 className="font-semibold text-foreground">
                                                            {agenda.title}
                                                        </h3>
                                                        <p className="text-sm text-muted-foreground">
                                                            {format(new Date(agenda.date), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                                                        </p>
                                                    </div>
                                                </div>
                                                {agenda.notes && (
                                                    <p className="text-sm text-muted-foreground">{agenda.notes}</p>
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

export default function AgendasFreelaPage() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Não renderiza até estar montado no cliente
    if (!mounted) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    return <AgendasFreelaContent />;
}
