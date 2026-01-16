'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from 'react-toastify'
import { ToastContainer } from 'react-toastify'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    // Validação básica
    if (!email.trim()) {
      toast.error('Por favor, informe seu email')
      return
    }

    // Validação de formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email.trim())) {
      toast.error('Por favor, informe um email válido')
      return
    }

    try {
      setIsLoading(true)
      const res = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      })

      const data = await res.json()

      if (!res.ok) {
        // Trata erros específicos de configuração de email
        if (data.error === 'EMAIL_CONFIG_ERROR') {
          toast.error('Erro na configuração do servidor de email. Entre em contato com o suporte.')
          return
        }
        if (data.error === 'EMAIL_CONNECTION_ERROR') {
          toast.error('Erro ao conectar com servidor de email. Tente novamente em alguns instantes.')
          return
        }
        throw new Error(data.error || data.message || 'Erro ao enviar email de recuperação')
      }

      // Verificar se o usuário foi encontrado
      if (data.userFound === false) {
        toast.error(data.message || 'Este email não está cadastrado em nosso sistema.')
        return
      }

      // Verificar se houve erro no envio mas ainda retornou sucesso (por segurança)
      if (data.success === false && data.message) {
        toast.error(data.message)
        return
      }

      toast.success(data.message || 'Email de recuperação enviado! Verifique sua caixa de entrada.')
      setIsSubmitted(true)
    } catch (error: any) {
      console.error('Erro ao solicitar recuperação de senha:', error)
      toast.error(error.message || 'Erro ao enviar email de recuperação')
    } finally {
      setIsLoading(false)
    }
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-md">
          <Card className="shadow-lg">
            <CardHeader className="space-y-1 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-primary"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <CardTitle className="text-2xl font-bold">Email enviado!</CardTitle>
              <CardDescription>
                Enviamos um link de recuperação para <strong>{email}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-center text-muted-foreground">
                Verifique sua caixa de entrada e siga as instruções para redefinir sua senha.
              </p>
              <div className="space-y-2">
                <Button
                  type="button"
                  className="w-full"
                  size="lg"
                  onClick={() => {
                    setIsSubmitted(false)
                    setEmail('')
                  }}
                >
                  Enviar novamente
                </Button>
                <Link href="/sigin" className="block">
                  <Button type="button" variant="outline" className="w-full" size="lg">
                    Voltar para o login
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="w-full max-w-md">
        <Card className="shadow-lg">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-2xl font-bold">Recuperar senha</CardTitle>
            <CardDescription>
              Digite seu email para receber um link de recuperação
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
                  className="w-full"
                  disabled={isLoading}
                />
              </div>
              <Button 
                type="submit" 
                className="w-full" 
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? 'Enviando...' : 'Enviar link de recuperação'}
              </Button>
            </form>
            <div className="mt-6 text-center text-sm">
              <Link
                href="/sigin"
                className="text-primary font-medium hover:underline"
              >
                ← Voltar para o login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

