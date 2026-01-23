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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { maskCNPJ, maskCPF } from '@/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { registerUser } from './actions';
import { toast } from 'react-toastify';

export default function Register() {
    const router = useRouter();

    const [userType, setUserType] = useState<'prestador' | 'cliente'>('prestador');

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [emailError, setEmailError] = useState('');
    const [password, setPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [confirmPasswordError, setConfirmPasswordError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [cpf, setCpf] = useState('');
    const [cnpj, setCnpj] = useState('');
    const [equipamento, setEquipamento] = useState('');
    const [especialidade, setEspecialidade] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // Função para validar email
    const validateEmail = (emailValue: string): boolean => {
        // Remove espaços em branco
        const trimmedEmail = emailValue.trim();
        
        // Verifica se está vazio
        if (!trimmedEmail) {
            setEmailError('Email é obrigatório');
            return false;
        }

        // Regex para validar formato de email
        // Permite: letras, números, pontos, hífens, underscores, arroba
        // Não permite: espaços, caracteres especiais inválidos
        const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        
        // Verifica se contém caracteres inválidos
        const invalidChars = /[<>()[\]{}|\\\/\s,;:!?#$%^&*+=`~]/;
        if (invalidChars.test(trimmedEmail)) {
            setEmailError('Email contém caracteres inválidos');
            return false;
        }

        // Verifica formato básico
        if (!emailRegex.test(trimmedEmail)) {
            setEmailError('Formato de email inválido');
            return false;
        }

        // Verifica se não começa ou termina com ponto, hífen ou underscore
        if (/^[._-]|[._-]$/.test(trimmedEmail.split('@')[0])) {
            setEmailError('Email não pode começar ou terminar com ponto, hífen ou underscore');
            return false;
        }

        // Verifica se não tem pontos consecutivos
        if (trimmedEmail.includes('..')) {
            setEmailError('Email não pode conter pontos consecutivos');
            return false;
        }

        // Verifica se tem apenas um @
        const atCount = (trimmedEmail.match(/@/g) || []).length;
        if (atCount !== 1) {
            setEmailError('Email deve conter exatamente um @');
            return false;
        }

        // Verifica se o domínio é válido
        const parts = trimmedEmail.split('@');
        if (parts.length !== 2) {
            setEmailError('Formato de email inválido');
            return false;
        }

        const [localPart, domain] = parts;
        
        // Valida parte local (antes do @)
        if (localPart.length === 0 || localPart.length > 64) {
            setEmailError('A parte local do email deve ter entre 1 e 64 caracteres');
            return false;
        }

        // Valida domínio
        if (domain.length === 0 || domain.length > 255) {
            setEmailError('O domínio do email é inválido');
            return false;
        }

        // Verifica se o domínio tem pelo menos um ponto
        if (!domain.includes('.')) {
            setEmailError('O domínio do email deve conter pelo menos um ponto');
            return false;
        }

        // Verifica se a extensão do domínio tem pelo menos 2 caracteres
        const domainParts = domain.split('.');
        const extension = domainParts[domainParts.length - 1];
        if (extension.length < 2) {
            setEmailError('A extensão do domínio deve ter pelo menos 2 caracteres');
            return false;
        }

        setEmailError('');
        return true;
    };

    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const emailValue = e.target.value;
        setEmail(emailValue);
        
        // Valida em tempo real apenas se o usuário já digitou algo
        if (emailValue.length > 0) {
            validateEmail(emailValue);
        } else {
            setEmailError('');
        }
    };

    // Função para validar senha forte
    const validatePassword = (passwordValue: string): boolean => {
        // Remove espaços em branco
        const trimmedPassword = passwordValue.trim();
        
        // Verifica se está vazio
        if (!trimmedPassword) {
            setPasswordError('Senha é obrigatória');
            return false;
        }

        // Verifica tamanho mínimo
        if (trimmedPassword.length < 8) {
            setPasswordError('A senha deve ter no mínimo 8 caracteres');
            return false;
        }

        // Verifica se tem pelo menos uma letra maiúscula
        if (!/[A-Z]/.test(trimmedPassword)) {
            setPasswordError('A senha deve conter pelo menos uma letra maiúscula');
            return false;
        }

        // Verifica se tem pelo menos um número
        if (!/[0-9]/.test(trimmedPassword)) {
            setPasswordError('A senha deve conter pelo menos um número');
            return false;
        }

        // Verifica se tem pelo menos um caractere especial
        if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(trimmedPassword)) {
            setPasswordError('A senha deve conter pelo menos um caractere especial (!@#$%^&* etc.)');
            return false;
        }

        setPasswordError('');
        return true;
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const passwordValue = e.target.value;
        setPassword(passwordValue);
        
        // Valida em tempo real apenas se o usuário já digitou algo
        if (passwordValue.length > 0) {
            validatePassword(passwordValue);
            // Se já tem confirmPassword, valida também a confirmação
            if (confirmPassword) {
                if (passwordValue !== confirmPassword) {
                    setConfirmPasswordError('As senhas não coincidem');
                } else {
                    setConfirmPasswordError('');
                }
            }
        } else {
            setPasswordError('');
        }
    };

    const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const confirmValue = e.target.value;
        setConfirmPassword(confirmValue);
        
        // Valida se as senhas coincidem
        if (confirmValue.length > 0) {
            if (password !== confirmValue) {
                setConfirmPasswordError('As senhas não coincidem');
            } else {
                setConfirmPasswordError('');
            }
        } else {
            setConfirmPasswordError('');
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);
    
        // Valida email
        if (!validateEmail(email)) {
            toast.error('Email inválido');
            setIsLoading(false);
            return;
        }
    
        // Valida senha
        if (!validatePassword(password)) {
            toast.error('Senha não atende aos requisitos');
            setIsLoading(false);
            return;
        }
    
        // Confirmação de senha
        if (password !== confirmPassword) {
            setConfirmPasswordError('As senhas não coincidem');
            toast.error('As senhas não coincidem');
            setIsLoading(false);
            return;
        }
    
        const registrationData = {
            name,
            email,
            password,
            userType,
            cpf,
            cnpj,
            equipamento,
            especialidade,
        };
    
        try {
            const result = await registerUser(registrationData);
    
            if (result?.success) {
                toast.success('Conta criada com sucesso!');
    
                setTimeout(() => {
                    router.push('/sigin');
                }, 800);
            } else if (result?.error) {
                toast.error(result.error);
            } else {
                toast.error('Erro inesperado ao criar a conta');
            }
        } catch (err) {
            console.error(err);
            toast.error('Erro ao comunicar com o servidor');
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
                            Criar conta
                        </CardTitle>
                        <CardDescription>
                            Preencha os dados abaixo para criar sua conta
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col gap-3">
                            <Label className="text-sm font-medium">
                                Tipo de usuário
                            </Label>

                            <div className="grid grid-cols-2 gap-3 mb-4">
                                {/* Prestador */}
                                <button
                                    type="button"
                                    onClick={() => setUserType('prestador')}
                                    className={`flex items-center justify-center py-3 rounded-lg border transition-colors ${
                                        userType === 'prestador'
                                            ? 'border-blue-600 bg-blue-50'
                                            : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
                                    }`}
                                >
                                    <span
                                        className={`font-medium ${
                                            userType === 'prestador'
                                                ? 'text-blue-600'
                                                : 'text-gray-500'
                                        }`}
                                    >
                                        Prestador
                                    </span>
                                </button>

                                {/* Cliente */}
                                <button
                                    type="button"
                                    onClick={() => setUserType('cliente')}
                                    className={`flex items-center justify-center py-3 rounded-lg border transition-colors ${
                                        userType === 'cliente'
                                            ? 'border-blue-600 bg-blue-50'
                                            : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
                                    }`}
                                >
                                    <span
                                        className={`font-medium ${
                                            userType === 'cliente'
                                                ? 'text-blue-600'
                                                : 'text-gray-500'
                                        }`}
                                    >
                                        Cliente
                                    </span>
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2 gap-3">
                                <Label htmlFor="name">Nome completo</Label>
                                <Input
                                    id="name"
                                    type="text"
                                    placeholder="Seu nome completo"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                    className="w-full"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="seu@email.com"
                                    value={email}
                                    onChange={handleEmailChange}
                                    onBlur={() => validateEmail(email)}
                                    required
                                    className={`w-full ${
                                        emailError
                                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                            : ''
                                    }`}
                                />
                                {emailError && (
                                    <p className="text-sm text-red-500 mt-1">
                                        {emailError}
                                    </p>
                                )}
                                {!emailError && email.length > 0 && (
                                    <p className="text-sm text-green-500 mt-1">
                                        ✓ Email válido
                                    </p>
                                )}
                            </div>

                            {/* Campos específicos de prestador */}
                            {userType === 'prestador' && (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="cpf">CPF</Label>
                                        <Input
                                            id="cpf"
                                            type="text"
                                            placeholder="000.000.000-00"
                                            value={cpf}
                                            onChange={(e) =>
                                                setCpf(maskCPF(e.target.value))
                                            }
                                            className="w-full"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="cnpj">CNPJ</Label>
                                        <Input
                                            id="cnpj"
                                            type="text"
                                            placeholder="00.000.000/0000-00"
                                            value={cnpj}
                                            onChange={(e) =>
                                                setCnpj(
                                                    maskCNPJ(e.target.value)
                                                )
                                            }
                                            className="w-full"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="equipamento">
                                            Equipamento
                                        </Label>
                                        <Input
                                            id="equipamento"
                                            type="text"
                                            placeholder="Ex.: Canon R6, Sony A7III..."
                                            value={equipamento}
                                            onChange={(e) =>
                                                setEquipamento(e.target.value)
                                            }
                                            className="w-full"
                                        />
                                    </div>

                                    <div className="space-y-2 mb-4">
                                        <Label htmlFor="especialidade">
                                            Especialidade
                                        </Label>
                                        <Select
                                            value={especialidade}
                                            onValueChange={setEspecialidade}
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Selecione uma especialidade" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="FOTOGRAFO">Fotógrafo</SelectItem>
                                                <SelectItem value="EDITOR_FOTO">Editor de Foto</SelectItem>
                                                <SelectItem value="EDITOR_VIDEO">Editor de Vídeo</SelectItem>
                                                <SelectItem value="VIDEO_MAKER">Video Maker</SelectItem>
                                                <SelectItem value="DRONE_OPERADOR">Drone Operador</SelectItem>
                                                <SelectItem value="DESIGNER_GRAFICO">Designer Gráfico</SelectItem>
                                                <SelectItem value="PRODUTOR_AUDIOVISUAL">Produtor Audiovisual</SelectItem>
                                                <SelectItem value="OUTRO">Outro</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2">
                                <Label htmlFor="password">Senha</Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={handlePasswordChange}
                                        onBlur={() => validatePassword(password)}
                                        required
                                        className={`w-full pr-10 ${
                                            passwordError
                                                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                                : ''
                                        }`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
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
                                <Label htmlFor="confirmPassword">
                                    Confirmar senha
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="confirmPassword"
                                        type={
                                            showConfirmPassword
                                                ? 'text'
                                                : 'password'
                                        }
                                        placeholder="••••••••"
                                        value={confirmPassword}
                                        onChange={handleConfirmPasswordChange}
                                        onBlur={() => {
                                            if (confirmPassword && password !== confirmPassword) {
                                                setConfirmPasswordError('As senhas não coincidem');
                                            } else {
                                                setConfirmPasswordError('');
                                            }
                                        }}
                                        required
                                        className={`w-full pr-10 ${
                                            confirmPasswordError
                                                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                                : ''
                                        }`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                !showConfirmPassword
                                            )
                                        }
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

                            <Button type="submit" className="w-full" size="lg">
                                {isLoading ? 'Carregando...' : 'Criar Conta'}
                            </Button>
                        </form>

                        <div className="mt-6 text-center text-sm">
                            <span className="text-muted-foreground">
                                Já tem uma conta?{' '}
                            </span>
                            <Link
                                href="/sigin"
                                className="text-primary font-medium hover:underline"
                            >
                                Entrar
                            </Link>
                        </div>

                        {/* <div className="mt-6">
                            <div className="relative">
                                <div className="absolute inset-0 flex items-center">
                                    <span className="w-full border-t" />
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-card px-2 text-muted-foreground">
                                        Ou continue com
                                    </span>
                                </div>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => console.log('Google login')}
                                >
                                    <svg
                                        className="mr-2 h-4 w-4"
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                            fill="#4285F4"
                                        />
                                        <path
                                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                            fill="#34A853"
                                        />
                                        <path
                                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                            fill="#FBBC05"
                                        />
                                        <path
                                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                            fill="#EA4335"
                                        />
                                    </svg>
                                    Google
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => console.log('GitHub login')}
                                >
                                    <svg
                                        className="mr-2 h-4 w-4"
                                        fill="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            fillRule="evenodd"
                                            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                    GitHub
                                </Button>
                            </div>
                        </div> */}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
