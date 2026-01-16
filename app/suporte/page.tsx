'use client';

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Sidebarclient from '../sidebarclient/page';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Send, MessageSquare, HelpCircle, Mail, Phone } from 'lucide-react';
import { toast } from 'react-toastify';

export default function SuportePage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [formData, setFormData] = useState({
        subject: '',
        category: '',
        message: '',
    });
    const [sending, setSending] = useState(false);

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated' || !session) {
            router.push('/sigin');
            return;
        }
    }, [status, session, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!formData.subject || !formData.category || !formData.message) {
            toast.error('Por favor, preencha todos os campos');
            return;
        }

        try {
            setSending(true);
            
            // Aqui você faria a chamada para a API de suporte
            // Por enquanto, apenas simulamos
            await new Promise((resolve) => setTimeout(resolve, 1000));
            
            toast.success('Mensagem enviada com sucesso! Entraremos em contato em breve.');
            setFormData({
                subject: '',
                category: '',
                message: '',
            });
        } catch (error) {
            toast.error('Erro ao enviar mensagem. Tente novamente.');
        } finally {
            setSending(false);
        }
    };

    const handleChange = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    return (
        <div className="flex min-h-screen bg-background">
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
                    </div>
                </div>
            </main>
        </div>
    );
}
