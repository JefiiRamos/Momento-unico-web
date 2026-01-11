'use client'

import { useNotifications } from '@/hooks/use-notifications'
import { useSession } from 'next-auth/react'
import { useEffect } from 'react'

/**
 * Provider global para notificações em tempo real
 * Este componente deve ser adicionado ao layout principal
 * NOTA: Desabilitado para clientes (role CLIENTE)
 */
export function NotificationProvider() {
  const { data: session, status } = useSession()
  
  // Só habilitar notificações se o usuário estiver autenticado E não for cliente
  const isAuthenticated = status === 'authenticated' && !!session
  const isClient = session?.user?.role === 'CLIENTE'
  const shouldEnable = isAuthenticated && !isClient
  
  const { notifications, unreadCount } = useNotifications({
    pollingInterval: 10000, // Verificar a cada 10 segundos
    showToasts: true,
    enabled: shouldEnable, // Desabilitado para clientes
  })

  // O hook já gerencia os toasts automaticamente
  // Este componente apenas mantém o hook ativo
  useEffect(() => {
    // Opcional: sincronizar contador de não lidas com algum contexto global
    // Por exemplo, atualizar badge no menu
  }, [unreadCount])

  return null // Este componente não renderiza nada
}
