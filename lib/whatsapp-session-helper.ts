import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

/**
 * Gera o nome da sessão do WhatsApp baseado no ID do usuário
 * Formato: user_{userId}
 */
export function getUserSessionName(userId: number): string {
    return `user_${userId}`;
}

/**
 * Obtém o ID do usuário logado a partir da sessão
 */
export async function getCurrentUserId(): Promise<number | null> {
    try {
        const session = await getServerSession(authOptions);
        
        if (!session?.user?.email) {
            return null;
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true },
        });

        return user?.id || null;
    } catch (error) {
        console.error('Erro ao obter ID do usuário:', error);
        return null;
    }
}

/**
 * Obtém o nome da sessão do WhatsApp para o usuário logado
 */
export async function getCurrentUserSessionName(): Promise<string | null> {
    const userId = await getCurrentUserId();
    if (!userId) {
        return null;
    }
    return getUserSessionName(userId);
}
