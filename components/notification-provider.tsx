'use client'

import { useNotifications } from '@/hooks/use-notifications'
import { useSession } from 'next-auth/react'
import { useEffect, useMemo } from 'react'

/**
 * Provider global para notificações em tempo real
 * Este componente deve ser adicionado ao layout principal
 * NOTA: Desabilitado para clientes (role CLIENTE)
 * 
 * IMPORTANTE: Sempre chama os hooks na mesma ordem para evitar erros do React
 */
export function NotificationProvider() {
  // SEMPRE chama useSession primeiro, independente de condições
  const { data: session, status } = useSession()
  
  // Calcula se deve habilitar notificações usando useMemo para evitar recálculos
  const shouldEnable = useMemo(() => {
    // Se está carregando ou não autenticado, desabilita
    if (status === 'loading' || status === 'unauthenticated') {
      return false
    }
    
    // Se está autenticado mas é cliente, desabilita
    if (status === 'authenticated' && session?.user?.role === 'CLIENTE') {
      return false
    }
    
    // Caso contrário, habilita
    return status === 'authenticated' && !!session
  }, [status, session])
  
  // SEMPRE chama useNotifications, mas com enabled baseado na condição
  // Isso garante que os hooks sejam sempre chamados na mesma ordem
  const { notifications, unreadCount } = useNotifications({
    pollingInterval: 10000, // Verificar a cada 10 segundos
    showToasts: true,
    enabled: shouldEnable, // Desabilitado quando não deve buscar notificações
  })

  // SEMPRE chama useEffect, independente de condições
  useEffect(() => {
    // Opcional: sincronizar contador de não lidas com algum contexto global
    // Por exemplo, atualizar badge no menu
    // Este efeito sempre roda, mas não faz nada se não houver notificações
  }, [unreadCount])

  // SEMPRE retorna null (não renderiza nada visualmente)
  return null
}
