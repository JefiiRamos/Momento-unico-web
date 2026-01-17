'use client';

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Loader2, Smartphone, CheckCircle2, XCircle, QrCode, RefreshCw, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import Sidebar from '@/app/sidebar/page';
import Sidebarclient from '@/app/sidebarclient/page';
import Sidebarfreela from '@/app/sidebarfreela/page';

type WhatsAppStatus = {
    connected: boolean;
    phoneNumber?: string;
    name?: string;
    qrCode?: string;
    status: 'disconnected' | 'connecting' | 'connected' | 'error';
    message?: string;
};

export default function WhatsAppConfigPage() {
    const [mounted, setMounted] = useState(false);
    const { data: session, status: sessionStatus } = useSession();
    const [whatsappStatus, setWhatsappStatus] = useState<WhatsAppStatus>({
        connected: false,
        status: 'disconnected',
    });
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
    const [showQRModal, setShowQRModal] = useState(false);

    // Garante que o componente só renderiza no cliente
    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted) return;
        
        checkConnection();
        
        // Polling para verificar status da conexão
        const interval = setInterval(() => {
            if (whatsappStatus.status === 'connecting' || showQRModal) {
                checkConnection();
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [mounted, whatsappStatus.status, showQRModal]);

    const checkConnection = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/whatsapp/status');
            if (res.ok) {
                const data = await res.json();
                setWhatsappStatus(data);
                if (data.qrCode) {
                    setQrCodeUrl(data.qrCode);
                    // Mantém o modal aberto se ainda estiver conectando
                    if (data.status === 'connecting' && !showQRModal) {
                        setShowQRModal(true);
                    }
                } else {
                    // Fecha o modal se conectar com sucesso
                    if (data.connected) {
                        setShowQRModal(false);
                    }
                }
            }
        } catch (error) {
            console.error('Erro ao verificar conexão:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleConnect = async () => {
        try {
            setConnecting(true);
            setShowQRModal(true); // Abre o modal imediatamente
            setWhatsappStatus({
                connected: false,
                status: 'connecting',
            });

            const res = await fetch('/api/whatsapp/connect', {
                method: 'POST',
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.error || 'Erro ao iniciar conexão');
            }

            const data = await res.json();
            
            if (data.qrCode) {
                setQrCodeUrl(data.qrCode);
                setWhatsappStatus({
                    connected: false,
                    status: 'connecting',
                    qrCode: data.qrCode,
                });
                toast.info('Escaneie o QR Code com seu WhatsApp');
            } else if (data.creating) {
                // Se está criando, mantém o modal aberto e aguarda
                toast.info('Aguardando QR Code...');
                setWhatsappStatus({
                    connected: false,
                    status: 'connecting',
                });
            } else {
                // Se não recebeu QR Code, tenta obter do status
                toast.info('Aguardando QR Code...');
                // O QR Code será obtido pelo polling que já está configurado
            }
        } catch (error) {
            console.error('Erro ao conectar:', error);
            setWhatsappStatus({
                connected: false,
                status: 'error',
                message: error instanceof Error ? error.message : 'Erro ao iniciar conexão',
            });
            toast.error(error instanceof Error ? error.message : 'Erro ao conectar WhatsApp');
            setShowQRModal(false); // Fecha o modal se houver erro
        } finally {
            setConnecting(false);
        }
    };

    const handleDisconnect = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/whatsapp/disconnect', {
                method: 'POST',
            });

            if (!res.ok) throw new Error('Erro ao desconectar');

            setWhatsappStatus({
                connected: false,
                status: 'disconnected',
            });
            setQrCodeUrl(null);
            setShowQRModal(false); // Fecha o modal ao desconectar
            toast.success('WhatsApp desconectado com sucesso');
        } catch (error) {
            console.error('Erro ao desconectar:', error);
            toast.error('Erro ao desconectar WhatsApp');
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = () => {
        switch (whatsappStatus.status) {
            case 'connected':
                return (
                    <Badge className="bg-green-500 hover:bg-green-600">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Conectado
                    </Badge>
                );
            case 'connecting':
                return (
                    <Badge className="bg-yellow-500 hover:bg-yellow-600">
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        Conectando...
                    </Badge>
                );
            case 'error':
                return (
                    <Badge className="bg-red-500 hover:bg-red-600">
                        <XCircle className="h-3 w-3 mr-1" />
                        Erro
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline">
                        <XCircle className="h-3 w-3 mr-1" />
                        Desconectado
                    </Badge>
                );
        }
    };

    const getSidebar = () => {
        if (sessionStatus === 'loading' || !session?.user?.role) return null;
        
        const role = session.user.role;
        const normalizedRole = typeof role === 'string' 
            ? role.trim().toUpperCase() 
            : String(role).trim().toUpperCase();
        
        switch (normalizedRole) {
            case 'ADMIN':
                return <Sidebar />;
            case 'CLIENTE':
                return <Sidebarclient />;
            case 'PRESTADOR':
                return <Sidebarfreela />;
            default:
                return null;
        }
    };

    // Aguarda montagem no cliente antes de renderizar
    if (!mounted) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    // Mostra loading enquanto carrega a sessão
    if (sessionStatus === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
        );
    }

    return (
        <>
            {/* Modal do QR Code */}
            <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <QrCode className="h-5 w-5" />
                            Conectar WhatsApp
                        </DialogTitle>
                        <DialogDescription>
                            Escaneie este código QR com seu WhatsApp para conectar
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col items-center justify-center space-y-4 py-4">
                        {qrCodeUrl ? (
                            <>
                                <div className="p-4 bg-white rounded-lg border-2 border-border">
                                    <img
                                        src={qrCodeUrl}
                                        alt="QR Code WhatsApp"
                                        className="w-64 h-64"
                                    />
                                </div>
                                <Alert>
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertTitle>Instruções</AlertTitle>
                                    <AlertDescription className="mt-2">
                                        <ol className="list-decimal list-inside space-y-1 text-sm">
                                            <li>Abra o WhatsApp no seu celular</li>
                                            <li>Vá em Configurações {'>'} Aparelhos conectados</li>
                                            <li>Toque em &quot;Conectar um aparelho&quot;</li>
                                            <li>Escaneie este QR Code</li>
                                        </ol>
                                    </AlertDescription>
                                </Alert>
                                <p className="text-xs text-muted-foreground text-center">
                                    O QR Code expira em 40 segundos. Aguarde a atualização automática.
                                </p>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center space-y-4 py-8">
                                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                                <p className="text-sm text-muted-foreground">
                                    Gerando QR Code...
                                </p>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <div className="flex min-h-screen bg-background">
                {getSidebar()}
                <div className="flex-1 flex flex-col">
                <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">
                            Configuração do WhatsApp
                        </h1>
                        <p className="text-muted-foreground">
                            Conecte sua conta do WhatsApp para enviar e receber mensagens
                        </p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        {/* Status da Conexão */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle>Status da Conexão</CardTitle>
                                    {getStatusBadge()}
                                </div>
                                <CardDescription>
                                    Status atual da sua conexão com WhatsApp
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {whatsappStatus.connected && whatsappStatus.phoneNumber && (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Smartphone className="h-4 w-4 text-muted-foreground" />
                                            <span className="text-sm font-medium">Número:</span>
                                            <span className="text-sm text-muted-foreground">
                                                {whatsappStatus.phoneNumber}
                                            </span>
                                        </div>
                                        {whatsappStatus.name && (
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium">Nome:</span>
                                                <span className="text-sm text-muted-foreground">
                                                    {whatsappStatus.name}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {whatsappStatus.status === 'error' && whatsappStatus.message && (
                                    <Alert variant="destructive">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertTitle>Erro</AlertTitle>
                                        <AlertDescription>
                                            {whatsappStatus.message}
                                        </AlertDescription>
                                    </Alert>
                                )}

                                <div className="flex gap-2">
                                    {!whatsappStatus.connected ? (
                                        <Button
                                            onClick={handleConnect}
                                            disabled={connecting || loading}
                                            className="flex-1"
                                        >
                                            {connecting ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                    Conectando...
                                                </>
                                            ) : (
                                                <>
                                                    <Smartphone className="h-4 w-4 mr-2" />
                                                    Conectar WhatsApp
                                                </>
                                            )}
                                        </Button>
                                    ) : (
                                        <Button
                                            onClick={handleDisconnect}
                                            disabled={loading}
                                            variant="destructive"
                                            className="flex-1"
                                        >
                                            <XCircle className="h-4 w-4 mr-2" />
                                            Desconectar
                                        </Button>
                                    )}
                                    <Button
                                        onClick={checkConnection}
                                        disabled={loading || connecting}
                                        variant="outline"
                                        size="icon"
                                    >
                                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Informações */}
                        <Card className="md:col-span-2">
                            <CardHeader>
                                <CardTitle>Sobre a Conexão</CardTitle>
                                <CardDescription>
                                    Informações importantes sobre a integração com WhatsApp
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <Alert>
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertTitle>Importante</AlertTitle>
                                    <AlertDescription>
                                        <ul className="list-disc list-inside space-y-1 mt-2">
                                            <li>A conexão é feita de forma segura usando o protocolo oficial do WhatsApp</li>
                                            <li>Você precisa manter o celular conectado à internet para receber mensagens</li>
                                            <li>As mensagens são sincronizadas entre o sistema e seu WhatsApp</li>
                                            <li>Você pode desconectar a qualquer momento</li>
                                        </ul>
                                    </AlertDescription>
                                </Alert>
                            </CardContent>
                        </Card>
                    </div>
                </main>
            </div>
        </div>
        </>
    );
}
