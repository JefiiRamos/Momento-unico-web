import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import NextAuth, { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

export const authOptions: NextAuthOptions = {
    secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
    // Define NEXTAUTH_URL se não estiver definido
    ...(process.env.NEXTAUTH_URL ? {} : { 
        // Em desenvolvimento, usa localhost
        // Em produção, deve ser definido no .env
    }),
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
              url = (metadata as any).originalError.message;
            }
      
            if (
              url.includes('/api/auth/session') ||
              url.includes('session') ||
              !url
            ) {
              return; // silencia
            }
          }
      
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
                if (process.env.NODE_ENV === 'development') {
                    console.log('[NextAuth Session] Role no token:', role);
                    console.log('[NextAuth Session] Role normalizado na session:', normalizedRole);
                }
            }
            // Retorna session mesmo se estiver vazio para evitar erros de conversão
            return session || {};
        },
        async redirect({ url, baseUrl }) {
            // Sempre que o NextAuth tentar redirecionar para a home,
            // nós mandamos para /redirect, que decide por role no SERVER
            if (url === baseUrl || url === `${baseUrl}/`) {
              return `${baseUrl}/redirect`;
            }
          
            // URLs relativas normais
            if (url.startsWith('/')) {
              return `${baseUrl}${url}`;
            }
          
            // URLs absolutas do mesmo domínio
            try {
              const parsed = new URL(url);
              if (parsed.origin === baseUrl) {
                return url;
              }
            } catch {}
          
            return baseUrl;
          }
          
    },
    pages: {
        signIn: '/sigin',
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

export { handler as GET, handler as POST };
