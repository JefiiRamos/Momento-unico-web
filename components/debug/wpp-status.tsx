'use client';

import { useEffect } from 'react';

/**
 * Obtém a URL base do WPPConnect baseado no ambiente
 * Para componentes client-side, detecta pelo hostname
 */
function getWppConnectBaseUrl(): string {
  // Prioridade 1: Variável de ambiente pública explícita
  if (process.env.NEXT_PUBLIC_WPP_API_URL) {
    return process.env.NEXT_PUBLIC_WPP_API_URL;
  }
  
  // Prioridade 2: Detecção automática por hostname
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    
    // Se estiver em produção (Vercel)
    if (hostname.includes('vercel.app') || hostname.includes('momento-unico')) {
      return 'https://wpcmomentounico.solidtech.digital';
    }
  }
  
  // Prioridade 3: Desenvolvimento local
  return 'http://localhost:3007';
}

export function WppStatusDebug() {
  useEffect(() => {
    const baseUrl = getWppConnectBaseUrl();
    fetch(`${baseUrl}/status`)
      .then(res => res.json())
      .then(data => {
        console.log('STATUS WPPCONNECT:', data);
      })
      .catch(err => {
        console.error('ERRO WPPCONNECT:', err);
      });
  }, []);

  return null; // não renderiza nada na tela
}
