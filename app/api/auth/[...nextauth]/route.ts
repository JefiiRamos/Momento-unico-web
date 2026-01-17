import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import NextAuth, { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

// Função para obter a URL base corretamente
function getBaseUrl(): string {
    // Prioridade 1: Variável de ambiente explícita
    if (process.env.NEXTAUTH_URL) {
        // Remove barra final se existir
        return process.env.NEXTAUTH_URL.replace(/\/$/, '');
    }
    
    // Prioridade 2: NEXT_PUBLIC_APP_URL
    if (process.env.NEXT_PUBLIC_APP_URL) {
        return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
    }
    
    // Prioridade 3: Vercel URL (produção)
    if (process.env.VERCEL_URL) {
        return `https://${process.env.VERCEL_URL.replace(/\/$/, '')}`;
    }
    
    // Prioridade 4: Desenvolvimento local
    return 'http://localhost:3000';
}

export const authOptions: NextAuthOptions = {
    secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
    session: {
        strategy: 'jwt',
        maxAge: 30 * 24 * 60 * 60, // 30 dias
        updateAge: 24 * 60 * 60, // Atualiza a sessão a cada 24 horas
    },
    useSecureCookies: process.env.NODE_ENV === 'production',
    cookies: {
        sessionToken: {
            name: `${process.env.NODE_ENV === 'production' ? '__Secure-' : ''}next-auth.session-token`,
            options: {
                httpOnly: true,
                sameSite: 'lax',
                path: '/',
                secure: process.env.NODE_ENV === 'production',
                maxAge: 30 * 24 * 60 * 60, // 30 dias
            },
        },
    },
    // Configuração adicional para evitar loops e silenciar erros esperados
    logger: {
        error(code, metadata) {
          // Silencia apenas erros de CLIENT_FETCH_ERROR relacionados a session em desenvolvimento
          // Isso evita spam no console quando o usuário não está autenticado
          if (code === 'CLIENT_FETCH_ERROR') {
            let url = '';
      
            if (
              metadata &&
              typeof metadata === 'object' &&
              'url' in metadata &&
              typeof (metadata as any).url === 'string'
            ) {
              url = (metadata as any).url;
            } else if (
              metadata &&
              typeof metadata === 'object' &&
              'originalError' in metadata &&
              (metadata as any).originalError instanceof Error
            ) {
              const errorMessage = (metadata as any).originalError.message || '';
              // Verifica se é erro de redirect loop
              if (errorMessage.includes('ERR_TOO_MANY_REDIRECTS') || 
                  errorMessage.includes('redirect')) {
                console.error('[next-auth][error] REDIRECT LOOP DETECTED:', code, metadata);
                return; // Não silencia erros de redirect - eles são importantes
              }
              url = errorMessage;
            }
      
            // Silencia apenas erros de session em páginas públicas (comportamento esperado)
            if (
              (url.includes('/api/auth/session') || url.includes('session')) &&
              process.env.NODE_ENV === 'development'
            ) {
              // Em desenvolvimento, silencia apenas se não for erro crítico
              return;
            }
          }
      
          // Loga todos os outros erros
          console.error('[next-auth][error]', code, metadata);
        },
      
        warn(code) {
            console.warn('[next-auth][warn]', code);
        }
      },
      
    providers: [
        CredentialsProvider({
            name: 'Credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Senha', type: 'password' },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    return null;
                }

                try {
                    const user = await prisma.user.findUnique({
                        where: { email: credentials.email },
                    });

                    if (!user || !user.password) {
                        return null;
                    }

                    const isValid = await bcrypt.compare(
                        credentials.password,
                        user.password
                    );

                    if (!isValid) {
                        return null;
                    }

                    // Retorna o usuário conforme o schema do Prisma
                    // O role é do tipo UserRole (CLIENTE, PRESTADOR, ADMIN)
                    // Normaliza o role para garantir consistência (converte para maiúsculas)
                    const userRole = user.role;
                    const normalizedUserRole = typeof userRole === 'string' 
                        ? userRole.trim().toUpperCase() 
                        : String(userRole).trim().toUpperCase();
                    
                    console.log('[NextAuth Authorize] Role do banco:', userRole, 'Normalizado:', normalizedUserRole);
                    
                    return {
                        id: user.id.toString(),
                        name: user.name,
                        email: user.email,
                        role: normalizedUserRole as 'CLIENTE' | 'PRESTADOR' | 'ADMIN',
                    };
                } catch (error) {
                    console.error('Erro ao autenticar usuário:', error);
                    // Em caso de erro de conexão, retorna null para evitar vazamento de informações
                    return null;
                }
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            // Na primeira vez que loga, "user" vem preenchido
            if (user) {
                // Normaliza o role para garantir consistência (converte para maiúsculas)
                const role = (user as any).role;
                const normalizedRole = typeof role === 'string' 
                    ? role.trim().toUpperCase() 
                    : String(role).trim().toUpperCase();
                
                token.role = normalizedRole;
                token.id = user.id;
                
                // Log para debug
                console.log('[NextAuth JWT] Role recebido:', role, 'Normalizado:', normalizedRole);
            }
            return token;
        },
        async session({ session, token }) {
            // Garante que session e session.user existam antes de acessar propriedades
            if (session && session.user) {
                (session.user as any).id = token.id || token.sub;
                
                // Normaliza o role novamente para garantir consistência
                const role = (token as any).role;
                const normalizedRole = typeof role === 'string' 
                    ? role.trim().toUpperCase() 
                    : String(role).trim().toUpperCase();
                
                (session.user as any).role = normalizedRole;
                
                // Log para debug em desenvolvimento
                
            }
            // Retorna session mesmo se estiver vazio para evitar erros de conversão
            return session || {};
        },
        async redirect({ url, baseUrl }) {
            // Evita loops de redirecionamento
            const currentBaseUrl = baseUrl || getBaseUrl();
            
            // Se a URL for a mesma do baseUrl, redireciona para /redirect
            if (url === currentBaseUrl || url === `${currentBaseUrl}/`) {
              return `${currentBaseUrl}/redirect`;
            }
          
            // URLs relativas normais (exceto /api/auth que pode causar loops)
            if (url.startsWith('/') && !url.startsWith('/api/auth')) {
              return `${currentBaseUrl}${url}`;
            }
          
            // URLs absolutas do mesmo domínio
            try {
              const parsed = new URL(url);
              if (parsed.origin === currentBaseUrl && !parsed.pathname.startsWith('/api/auth')) {
                return url;
              }
            } catch {
              // Se não conseguir fazer parse, retorna baseUrl
            }
          
            // Fallback seguro: retorna /redirect em vez de baseUrl para evitar loops
            return `${currentBaseUrl}/redirect`;
          }
          
    },
    pages: {
        signIn: '/sigin',
        error: '/sigin', // Redireciona erros para a página de login
    },
    // Desabilita debug em produção para evitar avisos
    debug: false,
    events: {
        async signIn({ user, account, profile }) {
            // Log para debug
            if (process.env.NODE_ENV === 'development') {
                console.log('Sign in event:', { userId: user.id });
            }
        },
    },
};

const handler = NextAuth(authOptions);

// Garante que todos os métodos HTTP sejam tratados
export { handler as GET, handler as POST };

// Trata métodos adicionais que podem ser necessários (OPTIONS para CORS)
export async function OPTIONS() {
    return new Response(null, { status: 200 });
}
