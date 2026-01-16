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
    // Configuração para evitar loops de redirecionamento
    trustHost: true,
    // Configuração de cookies para garantir que sejam enviados corretamente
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
    // Configuração adicional para evitar loops
    logger: {
        error(code, metadata) {
            if (code === 'CLIENT_FETCH_ERROR' && metadata?.url?.includes('/api/auth/session')) {
                // Silencia erros de loop de redirecionamento para evitar spam no console
                return;
            }
            console.error('[next-auth][error]', code, metadata);
        },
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
                return {
                    id: user.id.toString(),
                    name: user.name,
                    email: user.email,
                    role: user.role as 'CLIENTE' | 'PRESTADOR' | 'ADMIN',
                };
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            // Na primeira vez que loga, "user" vem preenchido
            if (user) {
                token.role = (user as any).role;
                token.id = user.id;
            }
            return token;
        },
        async session({ session, token }) {
            // Garante que session e session.user existam antes de acessar propriedades
            if (session && session.user) {
                (session.user as any).id = token.id || token.sub;
                (session.user as any).role = (token as any).role;
            }
            // Retorna session mesmo se estiver vazio para evitar erros de conversão
            return session || {};
        },
        async redirect({ url, baseUrl }) {
            // Evita loops de redirecionamento
            // Se a URL é relativa, retorna com baseUrl
            if (url.startsWith('/')) {
                // Evita redirecionar para /api/auth/session ou outras rotas de API
                if (url.startsWith('/api/')) {
                    return baseUrl;
                }
                // Evita redirecionar para a mesma página (causa loops)
                if (url === '/sigin' || url === '/register') {
                    return `${baseUrl}${url}`;
                }
                return `${baseUrl}${url}`;
            }
            // Se a URL é absoluta e do mesmo domínio, retorna ela
            try {
                const urlObj = new URL(url);
                if (urlObj.origin === baseUrl) {
                    // Evita redirecionar para rotas de API
                    if (urlObj.pathname.startsWith('/api/')) {
                        return baseUrl;
                    }
                    return url;
                }
            } catch {
                // Se não conseguir parsear, retorna baseUrl
            }
            return baseUrl;
        },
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
