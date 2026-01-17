'use client';

import { SessionProvider } from 'next-auth/react';
import { NotificationProvider } from '@/components/notification-provider';
import { useEffect, useState, useMemo, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Variável global para armazenar o fetch original (fora do componente)
// Isso garante que sempre temos acesso ao fetch nativo do navegador
let nativeFetch: typeof fetch | null = null;

export default function Providers({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    const pathname = usePathname();
    const originalFetchRef = useRef<typeof fetch | null>(null);

    // Páginas públicas onde não precisamos buscar sessão ativamente
    const publicPages = ['/sigin', '/register', '/forgotPassword', '/reset-password', '/'];
    const isPublicPage = useMemo(() => {
        return publicPages.includes(pathname || '');
    }, [pathname]);

    // Intercepta fetch APENAS em páginas públicas para evitar loops
    useEffect(() => {
        if (typeof window === 'undefined') {
            setMounted(true);
            return;
        }

        // Salva o fetch nativo do navegador apenas uma vez (na primeira execução)
        // Usa variável global para garantir que sempre temos o fetch original
        if (!nativeFetch) {
            // Salva o fetch nativo antes de qualquer interceptação
            nativeFetch = window.fetch.bind(window);
        }

        // Usa a referência global para garantir que sempre temos o fetch original
        const originalFetch = nativeFetch;

        // Só intercepta em páginas públicas para evitar loops
        if (!isPublicPage) {
            // Em páginas autenticadas, não intercepta - deixa o NextAuth gerenciar normalmente
            // Restaura o fetch original se estava interceptado
            if (window.fetch !== originalFetch) {
                window.fetch = originalFetch;
            }
            setMounted(true);
            return;
        }

        // Intercepta requisições fetch para /api/auth/session APENAS em páginas públicas
        const interceptedFetch = async (...args: Parameters<typeof fetch>) => {
            const url = typeof args[0] === 'string' 
                ? args[0] 
                : args[0] instanceof Request 
                    ? args[0].url 
                    : String(args[0]);
            
            // Se for uma requisição para /api/auth/session em página pública,
            // retorna uma resposta vazia válida sem fazer a requisição
            // Isso evita loops de redirecionamento
            if (url.includes('/api/auth/session')) {
                // Retorna uma sessão vazia válida para páginas públicas
                return Promise.resolve(
                    new Response(JSON.stringify({}), {
                        status: 200,
                        headers: { 
                            'Content-Type': 'application/json',
                            'Cache-Control': 'no-store, no-cache, must-revalidate',
                        },
                    })
                );
            }
            
            // Para outras requisições, usa o fetch original
            return originalFetch(...args);
        };
        
        // Aplica a interceptação apenas em páginas públicas
        window.fetch = interceptedFetch as typeof fetch;

        setMounted(true);

        return () => {
            // Restaura o fetch original quando sair da página pública ou desmontar
            if (nativeFetch) {
                window.fetch = nativeFetch;
            }
        };
    }, [isPublicPage]);

    // Sempre renderiza o SessionProvider, mesmo durante a renderização inicial
    // Isso garante que useSession() funcione corretamente em todos os componentes
    return (
        <SessionProvider
            refetchInterval={0}
            refetchOnWindowFocus={false}
        >
            {children}
            {/* Sempre renderiza NotificationProvider para manter ordem dos hooks consistente */}
            {/* Ele internamente decide se deve buscar notificações baseado na sessão */}
            <NotificationProvider />
        </SessionProvider>
    );
}
