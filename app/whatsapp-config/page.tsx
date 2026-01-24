'use client';

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react';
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

// Estados que indicam DESCONECTADO (não tentar conectar)
const DISCONNECTED_STATES = [
    'UNLAUNCHED',
    'DISCONNECTED',
    'NOTLOGGED',
    'UNPAIRED',
    'UNPAIRED_IDLE',
];

// Estados que indicam CONECTANDO (processo de conexão em andamento)
const CONNECTING_STATES = [
    'OPENING',
    'PAIRING',
    'QRCODE',
];

// Função para verificar se é um estado de desconectado
const isDisconnectedState = (message?: string): boolean => {
    if (!message) return false;
    const upperMessage = message.toUpperCase().trim();
    return DISCONNECTED_STATES.some(state => upperMessage.includes(state));
};

// Função para verificar se é um estado de conexão em andamento
const isConnectingState = (message?: string): boolean => {
    if (!message) return false;
    const upperMessage = message.toUpperCase().trim();
    return CONNECTING_STATES.some(state => upperMessage.includes(state));
};

export default function WhatsAppConfigPage() {
    const [whatsappStatus, setWhatsappStatus] = useState<WhatsAppStatus>({
        connected: false,
        status: 'disconnected',
    });
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
    const [showQRModal, setShowQRModal] = useState(false);
    const [userRole, setUserRole] = useState<string | null>(null);
    const [loadingRole, setLoadingRole] = useState(true);
    const [showAccessDeniedModal, setShowAccessDeniedModal] = useState(false);
    const [syncToastShown, setSyncToastShown] = useState(false); // Controla se o toast de sincronização já foi mostrado

    useEffect(() => {
        const fetchUserRole = async () => {
          try {
            const res = await fetch('/api/auth/session');
            if (res.ok) {
              const session = await res.json();
              if (session?.user?.role) {
                const role = session.user.role;
                setUserRole(role);
                
                // Verifica se é cliente e bloqueia acesso
                const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : String(role).trim().toUpperCase();
                if (normalizedRole === 'CLIENTE') {
                  setShowAccessDeniedModal(true);
                  setLoadingRole(false);
                  return; // Não continua carregando a página
                }
                
                // Se não for cliente, carrega a conexão
                checkConnection();
              }
            }
          } catch (error) {
            console.error('Erro ao buscar role do usuário:', error);
          } finally {
            setLoadingRole(false);
          }
        };
      
        fetchUserRole();
      
        const interval = setInterval(() => {
          // Só faz polling quando o modal estiver aberto (ou seja, durante conexão) e não for cliente
          if (showQRModal && !showAccessDeniedModal) {
            checkConnection();
          }
        }, 3000);
      
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [showQRModal, showAccessDeniedModal]);
      

    const checkConnection = async () => {
        try {
          setLoading(true);
      
          const res = await fetch("/api/whatsapp/status", { cache: "no-store" });
          const data = await res.json().catch(() => ({}));
      
          if (!res.ok) {
            // Ex: 401, 500, etc.
            setWhatsappStatus({
              connected: false,
              status: "error",
              message: data?.message || data?.error || `Erro ao verificar status (${res.status})`,
            });
            return;
          }
      
          setWhatsappStatus(data);
      
          if (data.qrCode) {
            setQrCodeUrl(data.qrCode);
            if (data.status === "connecting" && !showQRModal) {
              setShowQRModal(true);
            }
          } else {
            if (data.connected) {
              setShowQRModal(false);
              setQrCodeUrl(null);
              
              // Toast de sincronização quando já está conectado (ao carregar a página)
              if (!syncToastShown) {
                setSyncToastShown(true);
                toast.info("📱 Mantenha esta aba e o WhatsApp abertos para sincronizar as mensagens corretamente.", {
                  autoClose: 8000,
                });
              }
            }
          }
        } catch (error) {
          console.error("Erro ao verificar conexão:", error);
          setWhatsappStatus({
            connected: false,
            status: "error",
            message: "Falha de rede ao verificar status",
          });
        } finally {
          setLoading(false);
        }
      };
      
      // ✅ Função para fazer polling do QR code
      const startQRCodePolling = () => {
        let pollCount = 0;
        const maxPolls = 120; // 4 minutos (120 * 2s)
        
        const pollInterval = setInterval(async () => {
          pollCount++;
          
          if (pollCount > maxPolls) {
            clearInterval(pollInterval);
            toast.error("Tempo limite excedido. Tente novamente.");
            setShowQRModal(false);
            return;
          }
          
          try {
            console.log(`[QR Polling] Tentativa ${pollCount}/${maxPolls}...`);
            const statusRes = await fetch("/api/whatsapp/status", { cache: 'no-store' });
            const statusData = await statusRes.json();
            
            console.log(`[QR Polling] Resposta:`, {
              hasQrCode: !!statusData.qrCode,
              connected: statusData.connected,
              status: statusData.status,
              connectionState: statusData.connectionState,
            });
            
            if (statusData.qrCode) {
              clearInterval(pollInterval);
              setQrCodeUrl(statusData.qrCode);
              setWhatsappStatus({ 
                connected: false, 
                status: "connecting", 
                qrCode: statusData.qrCode 
              });
              toast.success("QR Code gerado! Escaneie com seu WhatsApp");
              return;
            }
            
            if (statusData.connected) {
              clearInterval(pollInterval);
              setWhatsappStatus({ connected: true, status: "connected" });
              toast.success("WhatsApp conectado com sucesso!");
              
              // Toast de sincronização - só mostra uma vez
              if (!syncToastShown) {
                setSyncToastShown(true);
                setTimeout(() => {
                  toast.info("📱 Mantenha esta aba e o WhatsApp abertos para sincronizar as mensagens corretamente.", {
                    autoClose: 10000, // 10 segundos
                  });
                }, 1500); // Aguarda 1.5s após o toast de sucesso
              }
              
              setShowQRModal(false);
              checkConnection();
              return;
            }
          } catch (pollError) {
            // Ignora erros de polling, continua tentando
            console.warn("Erro ao fazer polling do QR code:", pollError);
          }
        }, 2000); // Poll a cada 2 segundos (mais rápido)
      };

      const handleConnect = async () => {
        try {
          setConnecting(true);
          setShowQRModal(true);
          setWhatsappStatus({ connected: false, status: "connecting" });
          
          // Toast amigável imediato
          toast.info("🔄 Um momento, estamos conectando você ao WhatsApp...", {
            autoClose: 5000
          });
      
          // ✅ Timeout maior para permitir criação de sessão
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minutos
          
          try {
            const res = await fetch("/api/whatsapp/connect", { 
              method: "POST",
              signal: controller.signal 
            });
            clearTimeout(timeoutId);
            
            const data = await res.json().catch(() => ({}));
        
            // 1) erro HTTP (mas não timeout)
            if (!res.ok && res.status !== 504) {
              throw new Error(data?.error || data?.message || "Erro ao iniciar conexão");
            }
        
            // 2) backend respondeu 200 mas com ok:false
            if (data?.ok === false) {
              throw new Error(data?.message || "Não foi possível iniciar conexão agora");
            }
        
            if (data.qrCode) {
              setQrCodeUrl(data.qrCode);
              setWhatsappStatus({ connected: false, status: "connecting", qrCode: data.qrCode });
              toast.info("Escaneie o QR Code com seu WhatsApp");
              return;
            }
        
            if (data.creating) {
              toast.info("Aguardando QR Code...");
              // ✅ Inicia polling para obter QR code
              startQRCodePolling();
              return;
            }
        
            toast.info("Aguardando QR Code...");
            // ✅ Inicia polling mesmo sem creating explícito
            startQRCodePolling();
          } catch (fetchError: any) {
            clearTimeout(timeoutId);
            
            // ✅ Se for timeout ou 504, inicia polling
            if (fetchError.name === 'AbortError' || 
                fetchError.message?.includes('504') ||
                fetchError.message?.includes('timeout')) {
              toast.info("Aguardando QR Code... Isso pode levar alguns minutos.");
              startQRCodePolling();
              return;
            }
            
            throw fetchError;
          }
        } catch (error) {
          console.error("Erro ao conectar:", error);
          const message = error instanceof Error ? error.message : "Erro ao conectar WhatsApp";
      
          // ✅ Se for timeout, não fecha o modal, apenas mostra mensagem
          if (message.includes('timeout') || message.includes('504')) {
            toast.info("Aguardando QR Code... Isso pode levar alguns minutos.");
            startQRCodePolling();
            return;
          }
      
          setWhatsappStatus({ connected: false, status: "error", message });
          toast.error(message);
          setShowQRModal(false);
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
        // 1. Se está realmente conectado, mostra Conectado
        if (whatsappStatus.connected || whatsappStatus.status === 'connected') {
            return (
                <Badge className="bg-green-500 hover:bg-green-600">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Conectado
                </Badge>
            );
        }
        
        // 2. Mostra "Conectando..." APENAS quando o modal do QR Code está aberto
        if (showQRModal) {
            return (
                <Badge className="bg-yellow-500 hover:bg-yellow-600">
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    Conectando...
                </Badge>
            );
        }
        
        // 3. Default: Desconectado
        return (
            <Badge variant="outline">
                <XCircle className="h-3 w-3 mr-1" />
                Desconectado
            </Badge>
        );
    };

    const getSidebar = () => {
        if (loadingRole || !userRole) return null;
        
        const normalizedRole = userRole.trim().toUpperCase();
        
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

    // Se for cliente, mostra apenas o modal de acesso negado
    if (showAccessDeniedModal) {
        return (
            <Dialog open={showAccessDeniedModal} onOpenChange={() => {}}>
                <DialogContent className="sm:max-w-md border-destructive bg-destructive/10" showCloseButton={false}>
                    <DialogHeader>
                        <DialogTitle className="text-destructive text-xl flex items-center gap-2">
                            <AlertCircle className="h-5 w-5" />
                            Acesso Negado
                        </DialogTitle>
                        <DialogDescription className="text-destructive/90">
                            Você não tem permissão para acessar esta página.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-sm text-foreground">
                            Esta página é restrita apenas para administradores e prestadores de serviço.
                        </p>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button
                            onClick={() => {
                                if (typeof window !== 'undefined') {
                                    window.location.href = '/eventtimeline';
                                }
                            }}
                            variant="destructive"
                        >
                            Voltar
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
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

                                {/* Mostra mensagem amigável apenas quando o modal do QR está aberto */}
                                {showQRModal && !whatsappStatus.connected && (
                                    <Alert className="border-primary/50 bg-primary/5">
                                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                        <AlertTitle className="text-primary">Conectando...</AlertTitle>
                                        <AlertDescription>
                                            Um momento, estamos conectando você ao WhatsApp.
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
