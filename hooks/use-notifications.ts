'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { toast } from 'react-toastify'

export interface Notification {
  id: number
  title: string
  message: string
  read: boolean
  createdAt: string
}

interface UseNotificationsOptions {
  pollingInterval?: number // Intervalo em milissegundos (padrão: 10 segundos)
  showToasts?: boolean // Se deve mostrar toasts para novas notificações (padrão: true)
  enabled?: boolean // Se o polling está habilitado (padrão: true)
}

/**
 * Hook para gerenciar notificações em tempo real
 */
export function useNotifications(options: UseNotificationsOptions = {}) {
  const {
    pollingInterval = 10000, // 10 segundos
    showToasts = true,
    enabled = true,
  } = options

  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)
  const lastNotificationIdRef = useRef<number | null>(null)

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/notifications', {
        credentials: 'include', // Incluir cookies de autenticação
      })
      
      if (!response.ok) {
        // Se for 401 ou 403, apenas retorna silenciosamente (usuário não autenticado ou sem permissão)
        if (response.status === 401 || response.status === 403) {
          // Limpa as notificações e define loading como false
          setNotifications([])
          setUnreadCount(0)
          setIsLoading(false)
          return
        }
        
        // Para outros erros, apenas loga e retorna sem lançar exceção
        // Isso evita quebrar a aplicação quando há problemas temporários de rede
        console.warn('Erro ao buscar notificações:', response.status, response.statusText)
        setIsLoading(false)
        return
      }
      
      const data: Notification[] = await response.json()
      
      // Ordenar por data (mais recente primeiro)
      const sorted = data.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )

      // Se há notificações e estamos mostrando toasts
      if (showToasts && sorted.length > 0) {
        // Encontrar novas notificações (que não foram vistas antes)
        const newNotifications = lastNotificationIdRef.current
          ? sorted.filter(n => 
              !n.read && 
              n.id > lastNotificationIdRef.current!
            )
          : sorted.filter(n => !n.read).slice(0, 1) // Na primeira carga, mostrar apenas a mais recente não lida

        // Mostrar toasts para novas notificações
        newNotifications.forEach(notification => {
          toast.info(notification.message, {
            position: 'top-right',
            autoClose: 5000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
            className: 'notification-toast',
          })
        })
      }

      // Atualizar referência do último ID visto
      if (sorted.length > 0) {
        lastNotificationIdRef.current = Math.max(
          ...sorted.map(n => n.id),
          lastNotificationIdRef.current || 0
        )
      }

      setNotifications(sorted)
      setUnreadCount(sorted.filter(n => !n.read).length)
      setIsLoading(false)
    } catch (error) {
      // Trata erros de rede ou parsing de forma silenciosa
      // Não lança exceções para evitar quebrar a aplicação
      console.warn('Erro ao buscar notificações:', error)
      
      // Em caso de erro, mantém o estado anterior mas marca como não carregando
      setIsLoading(false)
      
      // Se for um erro de rede, não atualiza as notificações
      // Se for um erro de parsing, limpa as notificações
      if (error instanceof TypeError && error.message.includes('fetch')) {
        // Erro de rede - mantém estado anterior
        return
      }
      
      // Outros erros - limpa notificações
      setNotifications([])
      setUnreadCount(0)
    }
  }

  useEffect(() => {
    if (!enabled) {
      // Se desabilitado, limpa estados mas não busca notificações
      setIsLoading(false)
      return
    }

    // Buscar notificações imediatamente
    fetchNotifications()

    // Configurar polling
    const interval = setInterval(() => {
      fetchNotifications()
    }, pollingInterval)

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollingInterval, enabled])

  const markAsRead = async (notificationId: number) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ read: true }),
      })

      if (response.ok) {
        setNotifications(prev =>
          prev.map(n => (n.id === notificationId ? { ...n, read: true } : n))
        )
        setUnreadCount(prev => Math.max(0, prev - 1))
      }
    } catch (error) {
      console.error('Erro ao marcar notificação como lida:', error)
    }
  }

  const markAllAsRead = async () => {
    try {
      const unreadIds = notifications.filter(n => !n.read).map(n => n.id)
      await Promise.all(unreadIds.map(id => markAsRead(id)))
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error)
    }
  }

  return {
    notifications,
    isLoading,
    unreadCount,
    refresh: fetchNotifications,
    markAsRead,
    markAllAsRead,
  }
}
