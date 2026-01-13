'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { toast } from 'react-toastify'
import { ToastContainer } from 'react-toastify'
import { CheckCircle2, AlertCircle } from 'lucide-react'

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token')
  
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [confirmPasswordError, setConfirmPasswordError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  useEffect(() => {
    if (!token) {
      toast.error('Token inválido ou ausente')
      setTimeout(() => {
        router.push('/forgotPassword')
      }, 2000)
    }
  }, [token, router])

  // Função para validar senha forte
  const validatePassword = (passwordValue: string): boolean => {
    // Remove espaços em branco
    const trimmedPassword = passwordValue.trim()
    
    // Verifica se está vazio
    if (!trimmedPassword) {
      setPasswordError('Senha é obrigatória')
      return false
    }

    // Verifica tamanho mínimo
    if (trimmedPassword.length < 8) {
      setPasswordError('A senha deve ter no mínimo 8 caracteres')
      return false
    }

    // Verifica se tem pelo menos uma letra maiúscula
    if (!/[A-Z]/.test(trimmedPassword)) {
      setPasswordError('A senha deve conter pelo menos uma letra maiúscula')
      return false
    }

    // Verifica se tem pelo menos um número
    if (!/[0-9]/.test(trimmedPassword)) {
      setPasswordError('A senha deve conter pelo menos um número')
      return false
    }

    // Verifica se tem pelo menos um caractere especial
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(trimmedPassword)) {
      setPasswordError('A senha deve conter pelo menos um caractere especial (!@#$%^&* etc.)')
      return false
    }

    setPasswordError('')
    return true
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const passwordValue = e.target.value
    setPassword(passwordValue)
    
    // Valida em tempo real apenas se o usuário já digitou algo
    if (passwordValue.length > 0) {
      validatePassword(passwordValue)
      // Se já tem confirmPassword, valida também a confirmação
      if (confirmPassword) {
        if (passwordValue !== confirmPassword) {
          setConfirmPasswordError('As senhas não coincidem')
        } else {
          setConfirmPasswordError('')
        }
      }
    } else {
      setPasswordError('')
    }
  }

  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const confirmValue = e.target.value
    setConfirmPassword(confirmValue)
    
    // Valida se as senhas coincidem
    if (confirmValue.length > 0) {
      if (password !== confirmValue) {
        setConfirmPasswordError('As senhas não coincidem')
      } else {
        setConfirmPasswordError('')
      }
    } else {
      setConfirmPasswordError('')
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!token) {
      toast.error('Token inválido')
      return
    }

    if (!password || !confirmPassword) {
      toast.error('Preencha todos os campos')
      return
    }

    // Valida senha forte
    if (!validatePassword(password)) {
      toast.error('Por favor, crie uma senha forte antes de continuar')
      return
    }

    // Valida confirmação de senha
    if (password !== confirmPassword) {
      setConfirmPasswordError('As senhas não coincidem')
      toast.error('As senhas não coincidem')
      return
    }

    try {
      setIsLoading(true)
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          newPassword: password,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao redefinir senha')
      }

      toast.success('Senha redefinida com sucesso!')
      setIsSuccess(true)
      
      setTimeout(() => {
        router.push('/sigin')
      }, 2000)
    } catch (error: any) {
      console.error('Erro ao redefinir senha:', error)
      toast.error(error.message || 'Erro ao redefinir senha')
    } finally {
      setIsLoading(false)
    }
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <ToastContainer position="top-right" autoClose={3000} />
        <div className="w-full max-w-md">
          <Card className="shadow-lg">
            <CardHeader className="space-y-1 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
                <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <CardTitle className="text-2xl font-bold">Senha redefinida!</CardTitle>
              <CardDescription>
                Sua senha foi redefinida com sucesso
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-center text-muted-foreground">
                Você será redirecionado para a página de login...
              </p>
              <Link href="/sigin" className="block">
                <Button type="button" className="w-full" size="lg">
                  Ir para o login
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <ToastContainer position="top-right" autoClose={3000} />
        <div className="w-full max-w-md">
          <Card className="shadow-lg">
            <CardHeader className="space-y-1 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
                <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <CardTitle className="text-2xl font-bold">Token inválido</CardTitle>
              <CardDescription>
                O link de recuperação é inválido ou expirou
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-center text-muted-foreground">
                Por favor, solicite um novo link de recuperação de senha.
              </p>
              <Link href="/forgotPassword" className="block">
                <Button type="button" className="w-full" size="lg">
                  Solicitar novo link
                </Button>
              </Link>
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
            <CardTitle className="text-2xl font-bold">Redefinir senha</CardTitle>
            <CardDescription>
              Digite sua nova senha abaixo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Nova senha</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Digite sua nova senha"
                    value={password}
                    onChange={handlePasswordChange}
                    onBlur={() => validatePassword(password)}
                    required
                    className={`w-full pr-10 ${
                      passwordError
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : ''
                    }`}
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                    aria-label={
                      showPassword
                        ? 'Ocultar senha'
                        : 'Mostrar senha'
                    }
                  >
                    {showPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line
                          x1="2"
                          x2="22"
                          y1="2"
                          y2="22"
                        />
                      </svg>
                    )}
                  </button>
                </div>
                {passwordError && (
                  <p className="text-sm text-red-500 mt-1">
                    {passwordError}
                  </p>
                )}
                {!passwordError && password.length > 0 && (
                  <p className="text-sm text-green-500 mt-1">
                    ✓ Senha válida
                  </p>
                )}
                {password.length === 0 && (
                  <p className="text-sm text-muted-foreground mt-1">
                    A senha deve ter: mínimo 8 caracteres, 1 maiúscula, 1 número e 1 caractere especial
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar senha</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Digite a senha novamente"
                    value={confirmPassword}
                    onChange={handleConfirmPasswordChange}
                    onBlur={() => {
                      if (confirmPassword && password !== confirmPassword) {
                        setConfirmPasswordError('As senhas não coincidem')
                      } else {
                        setConfirmPasswordError('')
                      }
                    }}
                    required
                    className={`w-full pr-10 ${
                      confirmPasswordError
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : ''
                    }`}
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                    aria-label={
                      showConfirmPassword
                        ? 'Ocultar senha'
                        : 'Mostrar senha'
                    }
                  >
                    {showConfirmPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line
                          x1="2"
                          x2="22"
                          y1="2"
                          y2="22"
                        />
                      </svg>
                    )}
                  </button>
                </div>
                {confirmPasswordError && (
                  <p className="text-sm text-red-500 mt-1">
                    {confirmPasswordError}
                  </p>
                )}
                {!confirmPasswordError && confirmPassword.length > 0 && password === confirmPassword && (
                  <p className="text-sm text-green-500 mt-1">
                    ✓ Senhas coincidem
                  </p>
                )}
              </div>
              <Button 
                type="submit" 
                className="w-full" 
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? 'Redefinindo...' : 'Redefinir senha'}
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

export default function ResetPassword() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-md">
          <Card className="shadow-lg">
            <CardHeader className="space-y-1 text-center">
              <CardTitle className="text-2xl font-bold">Carregando...</CardTitle>
              <CardDescription>
                Aguarde enquanto carregamos a página
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
}
