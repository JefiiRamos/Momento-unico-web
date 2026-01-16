'use client';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';

export default function SignIn() {
    const router = useRouter();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        // Validação básica
        if (!email.trim()) {
            toast.error('Por favor, informe seu email');
            return;
        }
        
        if (!password.trim()) {
            toast.error('Por favor, informe sua senha');
            return;
        }

        try {
            setIsLoading(true);

            const result = await signIn('credentials', {
                redirect: false,
                email: email.trim(),
                password,
            });

            // Tratamento de erros específicos
            if (!result) {
                toast.error('Erro ao processar login. Tente novamente.');
                return;
            }

            if (result.error) {
                // Mensagens de erro mais específicas baseadas no tipo de erro
                switch (result.error) {
                    case 'CredentialsSignin':
                        toast.error('Email ou senha incorretos. Verifique suas credenciais e tente novamente.');
                        break;
                    case 'EmailNotVerified':
                        toast.error('Seu email ainda não foi verificado. Verifique sua caixa de entrada.');
                        break;
                    case 'AccountDisabled':
                        toast.error('Sua conta está desativada. Entre em contato com o suporte.');
                        break;
                    case 'TooManyRequests':
                        toast.error('Muitas tentativas de login. Aguarde alguns minutos antes de tentar novamente.');
                        break;
                    default:
                        toast.error(`Erro ao fazer login: ${result.error}. Tente novamente.`);
                }
                return;
            }

            // Login bem-sucedido: aguarda a sessão ser criada antes de redirecionar
            toast.success('Login realizado com sucesso!');
            
            // Aguarda um pouco para garantir que o cookie de sessão seja definido
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Tenta verificar a sessão algumas vezes antes de redirecionar
            let sessionConfirmed = false;
            let redirectUrl = '/dashboard';
            
            for (let attempt = 0; attempt < 3; attempt++) {
                try {
                    const sessionCheck = await fetch('/api/auth/session', {
                        method: 'GET',
                        credentials: 'include',
                        cache: 'no-store',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                    });
                    
                    if (sessionCheck.ok) {
                        const sessionData = await sessionCheck.json();
                        if (sessionData?.user) {
                            // Sessão confirmada, redireciona baseado no role
                            const role = sessionData.user.role;
                            
                            if (role === 'CLIENTE') {
                                redirectUrl = '/eventtimeline';
                            } else if (role === 'PRESTADOR') {
                                redirectUrl = '/dashboardfreela';
                            } else if (role === 'ADMIN') {
                                redirectUrl = '/dashboard';
                            }
                            
                            sessionConfirmed = true;
                            break;
                        }
                    }
                } catch (error) {
                    console.warn(`Tentativa ${attempt + 1} de verificar sessão falhou:`, error);
                }
                
                // Aguarda antes da próxima tentativa
                if (attempt < 2) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }
            
            // Aguarda mais um pouco para garantir que o cookie seja totalmente propagado
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Redireciona usando window.location.replace para forçar reload completo
            // Isso garante que a sessão seja lida corretamente do servidor
            // Usa replace para evitar que o usuário possa voltar para a página de login
            if (typeof window !== 'undefined') {
                window.location.replace(redirectUrl);
            }
        } catch (error) {
            console.error('Erro ao fazer login:', error);
            
            // Mensagens de erro mais específicas
            if (error instanceof TypeError && error.message.includes('fetch')) {
                toast.error('Erro de conexão. Verifique sua internet e tente novamente.');
            } else if (error instanceof Error) {
                toast.error(`Erro ao conectar ao servidor: ${error.message}`);
            } else {
                toast.error('Erro inesperado ao fazer login. Tente novamente em alguns instantes.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <div className="w-full max-w-md">
                <Card className="shadow-lg">
                    <CardHeader className="space-y-1 text-center">
                        <CardTitle className="text-2xl font-bold">
                            Bem-vindo de volta
                        </CardTitle>
                        <CardDescription>
                            Entre com sua conta para continuar
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="seu@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="password">Senha</Label>
                                    <Link
                                        href="/forgotPassword"
                                        className="text-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                    >
                                        Esqueceu a senha?
                                    </Link>
                                </div>

                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        required
                                        className="w-full pr-10"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                        disabled={isLoading}
                                    >
                                        {showPassword ? '👁️' : '🙈'}
                                    </button>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full"
                                size="lg"
                                disabled={isLoading}
                            >
                                {isLoading ? 'Carregando...' : 'Entrar'}
                            </Button>
                        </form>

                        <div className="mt-6 text-center text-sm">
                            <span className="text-muted-foreground">
                                Não tem uma conta?{' '}
                            </span>
                            <Link
                                href="/register"
                                className="text-primary font-medium hover:underline"
                            >
                                Criar conta
                            </Link>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
