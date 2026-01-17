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
import { useState } from 'react';
import { toast } from 'react-toastify';

export default function SignIn() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
      
        // Validação de campos vazios
        if (!email.trim()) {
          toast.error('Por favor, informe seu email');
          return;
        }
      
        if (!password.trim()) {
          toast.error('Por favor, informe sua senha');
          return;
        }

        // Validação de formato de email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
          toast.error('Por favor, informe um email válido');
          return;
        }
      
        try {
          setIsLoading(true);
      
          const result = await signIn('credentials', {
            email: email.trim(),
            password,
            callbackUrl: '/redirect',
            redirect: false,
          });

          if (result?.error) {
            // Erro de autenticação
            toast.error('Email ou senha incorretos. Verifique suas credenciais.');
          } else if (result?.ok) {
            // Login bem-sucedido
            toast.success('Login realizado com sucesso! Redirecionando...');
            // Redireciona manualmente após um breve delay para mostrar o toast
            setTimeout(() => {
              window.location.href = '/redirect';
            }, 500);
          }
      
        } catch (error) {
          console.error('Erro ao fazer login:', error);
          toast.error('Erro ao fazer login. Tente novamente.');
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
