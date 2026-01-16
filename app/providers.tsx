'use client';

import { SessionProvider } from 'next-auth/react';
import { NotificationProvider } from '@/components/notification-provider';
import { useEffect, useState, useMemo, useRef } from 'react';
import { usePathname } from 'next/navigation';

export default function Providers({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    const pathname = usePathname();
    const originalFetchRef = useRef<typeof fetch | null>(null);

    // Páginas públicas onde não precisamos buscar sessão ativamente
    const publicPages = ['/sigin', '/register', '/forgotPassword', '/reset-password', '/'];
    const isPublicPage = useMemo(() => {
        return publicPages.includes(pathname || '');
    }, [pathname]);

    // Intercepta fetch ANTES de montar o componente para evitar requisições iniciais
    useEffect(() => {
        if (typeof window === 'undefined') return;

        // Salva o fetch original apenas uma vez
        if (!originalFetchRef.current) {
            originalFetchRef.current = window.fetch;
        }

        const originalFetch = originalFetchRef.current;

        // Intercepta requisições fetch para /api/auth/session APENAS em páginas públicas
        const interceptedFetch = async (...args: Parameters<typeof fetch>) => {
            const url = typeof args[0] === 'string' 
                ? args[0] 
                : args[0] instanceof Request 
                    ? args[0].url 
                    : String(args[0]);
            
            // Se for uma requisição para /api/auth/session em página pública,
            // retorna uma resposta vazia válida sem fazer a requisição
            if (isPublicPage && url.includes('/api/auth/session')) {
                // Retorna um objeto vazio em vez de null para evitar erros de conversão
                return Promise.resolve(
                    new Response(JSON.stringify({}), {
                        status: 200,
                        headers: { 
                            'Content-Type': 'application/json',
                            'Cache-Control': 'no-store',
                        },
                    })
                );
            }
            
            // Para outras requisições, usa o fetch original
            try {
                return await originalFetch(...args);
            } catch (error) {
                // Se houver erro, retorna uma resposta de erro válida
                console.warn('Erro no fetch interceptado:', error);
                return Promise.resolve(
                    new Response(JSON.stringify({ error: 'Network error' }), {
                        status: 500,
                        headers: { 'Content-Type': 'application/json' },
                    })
                );
            }
        };
        
        // Aplica a interceptação
        window.fetch = interceptedFetch as typeof fetch;

        setMounted(true);

        return () => {
            // Restaura o fetch original quando sair da página pública ou desmontar
            if (originalFetchRef.current) {
                window.fetch = originalFetchRef.current;
            }
        };
    }, [isPublicPage]);

    // Evita problemas de hidratação e loops de redirecionamento
    if (!mounted) {
        return <>{children}</>;
    }

    return (
        <SessionProvider
            refetchInterval={0}
            refetchOnWindowFocus={false}
            basePath="/api/auth"
        >
            {children}
            {/* Sempre renderiza NotificationProvider para manter ordem dos hooks consistente */}
            {/* Ele internamente decide se deve buscar notificações baseado na sessão */}
            <NotificationProvider />
        </SessionProvider>
    );
}
