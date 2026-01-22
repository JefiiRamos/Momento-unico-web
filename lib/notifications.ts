import { prisma } from './prisma';

export interface CreateNotificationParams {
  userId: number;
  title: string;
  message: string;
}

/**
 * Cria uma notificação para um usuário específico
 */
export async function createNotification({
  userId,
  title,
  message,
}: CreateNotificationParams) {
  try {
    const notification = await prisma.notificationClient.create({
      data: {
        userId,
        title,
        message,
        read: false,
      },
    });

    return notification;
  } catch (error) {
    console.error('Erro ao criar notificação:', error);
    throw error;
  }
}

/**
 * Cria notificações para múltiplos usuários
 */
export async function createNotificationForUsers(
  userIds: number[],
  title: string,
  message: string
) {
  try {
    const notifications = await Promise.all(
      userIds.map((userId) =>
        prisma.notificationClient.create({
          data: {
            userId,
            title,
            message,
            read: false,
          },
        })
      )
    );

    return notifications;
  } catch (error) {
    console.error('Erro ao criar notificações:', error);
    throw error;
  }
}

/**
 * Cria notificação para todos os admins
 */
export async function createNotificationForAdmins(title: string, message: string) {
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });

    if (admins.length === 0) {
      return [];
    }

    const notifications = await createNotificationForUsers(
      admins.map((admin) => admin.id),
      title,
      message
    );

    return notifications;
  } catch (error) {
    console.error('Erro ao criar notificações para admins:', error);
    throw error;
  }
}

/**
 * Cria notificação de pagamento criado
 */
export async function notifyPaymentCreated(payment: {
  id: number;
  amount: number;
  userId: number;
  method: string;
}) {
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  return createNotification({
    userId: payment.userId,
    title: 'Novo Pagamento Registrado',
    message: `Um pagamento de ${formatCurrency(payment.amount)} foi registrado (Método: ${payment.method})`,
  });
}

/**
 * Cria notificação de pagamento atualizado
 */
export async function notifyPaymentUpdated(payment: {
  id: number;
  amount: number;
  userId: number;
  status: string;
  method: string;
}) {
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  return createNotification({
    userId: payment.userId,
    title: 'Pagamento Atualizado',
    message: `O pagamento #${payment.id} (${formatCurrency(payment.amount)}) foi atualizado. Novo status: ${payment.status}`,
  });
}

/**
 * Cria notificação de trabalho criado
 */
export async function notifyWorkCreated(work: {
  id: number;
  title: string;
  userId: number | null;
}) {
  if (!work.userId) return null;

  return createNotification({
    userId: work.userId,
    title: 'Novo Trabalho Criado',
    message: `Um novo trabalho foi criado: "${work.title}"`,
  });
}

/**
 * Cria notificação de trabalho atualizado
 */
export async function notifyWorkUpdated(work: {
  id: number;
  title: string;
  userId: number | null;
  status: string;
}) {
  if (!work.userId) return null;

  const statusMessages: Record<string, string> = {
    'Aberta': 'foi aberto',
    'Em Andamento': 'está em andamento',
    'Concluída': 'foi concluído',
    'Pendente': 'está pendente',
  };

  const statusMessage = statusMessages[work.status] || `foi atualizado para: ${work.status}`;

  return createNotification({
    userId: work.userId,
    title: 'Trabalho Atualizado',
    message: `O trabalho "${work.title}" ${statusMessage}.`,
  });
}
