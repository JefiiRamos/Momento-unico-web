'use client'

import { useNotifications } from '@/hooks/use-notifications'
import { useSession } from 'next-auth/react'
import { useEffect } from 'react'

/**
 * Provider global para notificações em tempo real
 * Este componente deve ser adicionado ao layout principal
 */
export function NotificationProvider() {
  const { data: session, status } = useSession()
  
  // Só habilitar notificações se o usuário estiver autenticado
  const isAuthenticated = status === 'authenticated' && !!session
  
  const { notifications, unreadCount } = useNotifications({
    pollingInterval: 10000, // Verificar a cada 10 segundos
    showToasts: true,
    enabled: isAuthenticated, // Só habilitar se estiver autenticado
  })

  // O hook já gerencia os toasts automaticamente
  // Este componente apenas mantém o hook ativo
  useEffect(() => {
    // Opcional: sincronizar contador de não lidas com algum contexto global
    // Por exemplo, atualizar badge no menu
  }, [unreadCount])

  return null // Este componente não renderiza nada
}
