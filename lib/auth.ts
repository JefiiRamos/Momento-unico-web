import { prisma } from '@/lib/prisma';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';

export const authOptions: NextAuthOptions = {
    providers: [
        CredentialsProvider({
            name: 'Credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(
                credentials: Record<'email' | 'password', string> | undefined,
                req, // 1. Adicionar o parâmetro req
            ) {
                if (!credentials?.email || !credentials?.password) {
                    return null;
                }

                const user = await prisma.user.findUnique({
                    where: { email: credentials.email },
                });

                if (!user || !user.password) {
                    return null;
                }

                const isPasswordValid = await bcrypt.compare(
                    credentials.password,
                    user.password,
                );

                if (!isPasswordValid) {
                    return null;
                }

                // 2. Retornar um objeto compatível com o tipo User do NextAuth
                return {
                    id: user.id.toString(), // ID como string
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    // Não inclua a senha no objeto retornado!
                };
            },
        }),
    ],
    session: {
        strategy: 'jwt',
    },
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
                token.role = user.role; // Assumindo que 'role' existe no seu modelo User
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id as string;
                session.user.role = token.role as string; // Ex: 'CLIENTE' ou 'PRESTADOR'
            }
            return session;
        },
    },
    pages: {
        signIn: '/sigin',
    },
};