import { NextResponse } from "next/server";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { getCurrentUserSessionName } from "@/lib/whatsapp-session-helper";

// Next.js (route handlers) — limite de execução aumentado para dar tempo ao WPPConnect
export const maxDuration = 30;

/**
 * CACHE + DEDUPE
 * - Evita spam de chamadas no WPPConnect e reduz 504 no nginx.
 * - Cache TTL curto para status (ex.: 10s)
 * - Deduplica requisições concorrentes (mesma sessão)
 */
type CachedStatus = {
  data: any;
  expiresAt: number;
};

const STATUS_TTL_MS = 5_000; // 5s - cache mais curto para atualizações mais frequentes
const WPP_TIMEOUT_MS = 15_000; // 15s - aumentado para dar mais tempo ao WPPConnect

const statusCache = new Map<string, CachedStatus>();
const inFlight = new Map<string, Promise<any>>();

function isExpired(entry: CachedStatus) {
  return Date.now() > entry.expiresAt;
}

function normalizeState(state: string | undefined): string {
  return (state || "UNKNOWN").toUpperCase();
}

function mapToFrontendStatus(state: string): "connected" | "connecting" | "disconnected" | "error" {
  // ajuste conforme seus estados reais do WPPConnect
  if (state === "CONNECTED") return "connected";
  if (state === "QRCODE" || state === "QR_CODE" || state === "CREATING" || state === "CONNECTING") return "connecting";
  if (state === "DISCONNECTED") return "disconnected";
  return "error";
}

function isDisconnectedByMessage(message?: string) {
  if (!message) return false;
  const m = message.toLowerCase();
  return (
    m.includes("não está disponível") ||
    m.includes("desconectado") ||
    m.includes("foi desconectado") ||
    m.includes("sessão não encontrada") ||
    m.includes("sessao nao encontrada")
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  const timeoutPromise = new Promise<T>((_, reject) => {
    setTimeout(() => reject(new Error("TIMEOUT")), timeoutMs);
  });
  return await Promise.race([promise, timeoutPromise]);
}

async function getStatusSafe(sessionName: string): Promise<any> {
  // 1) Cache válido
  const cached = statusCache.get(sessionName);
  if (cached && !isExpired(cached)) {
    return cached.data;
  }

  // 2) Se já tem chamada em andamento para a mesma sessão, reaproveita
  const existing = inFlight.get(sessionName);
  if (existing) {
    return existing;
  }

  // 3) Faz uma única chamada ao WPPConnect (com timeout)
  const p = (async () => {
    try {
      const status = await withTimeout(
        wppConnectClient.getConnectionStatus(sessionName),
        WPP_TIMEOUT_MS
      );

      // salva cache
      statusCache.set(sessionName, {
        data: status,
        expiresAt: Date.now() + STATUS_TTL_MS,
      });

      return status;
    } finally {
      // sempre remove do inFlight
      inFlight.delete(sessionName);
    }
  })();

  inFlight.set(sessionName, p);
  return p;
}

export async function GET() {
  try {
    const sessionName = await getCurrentUserSessionName();

    if (!sessionName) {
      return NextResponse.json(
        {
          connected: false,
          status: "disconnected",
          message: "Usuário não autenticado",
        },
        { status: 200 }
      );
    }

    let status: any;
    try {
      status = await getStatusSafe(sessionName);
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : String(err);

      // TIMEOUT controlado (não estoura 500)
      if (msg === "TIMEOUT" || msg.toLowerCase().includes("timeout")) {
        console.warn(`[WhatsApp Status] Timeout ao verificar status para ${sessionName}`);
        return NextResponse.json(
          {
            connected: false,
            status: "disconnected",
            message: "Timeout ao verificar status. O servidor pode estar sobrecarregado.",
          },
          { status: 200 }
        );
      }

      // qualquer outro erro na consulta do WPPConnect
      console.warn(`[WhatsApp Status] Erro ao consultar WPPConnect (${sessionName}):`, err);
      return NextResponse.json(
        {
          connected: false,
          status: "disconnected",
          message: "Falha ao consultar status do WhatsApp. Tente novamente.",
        },
        { status: 200 }
      );
    }

    const connectionState = normalizeState(status?.connectionState);
    const message = status?.message as string | undefined;

    // Detecta desconexão por estado ou mensagem
    const disconnected =
      connectionState === "DISCONNECTED" || isDisconnectedByMessage(message);

    // Se desconectado, já retorna
    if (disconnected) {
      return NextResponse.json(
        {
          connected: false,
          status: "disconnected",
          message: message || "WhatsApp foi desconectado. Reconecte para continuar.",
        },
        { status: 200 }
      );
    }

    // QR Code (se necessário)
    let qrCode: string | undefined = status?.qrcode?.base64Image;

    const needsQRCode =
      connectionState === "QRCODE" ||
      connectionState === "QR_CODE" ||
      connectionState === "CREATING";

    if (!qrCode && needsQRCode) {
      try {
        // Tenta obter QR Code com timeout maior
        console.log(`[WhatsApp Status] Buscando QR Code para ${sessionName}...`);
        const qrResponse = await withTimeout(
          wppConnectClient.getQRCode(sessionName),
          12_000 // 12s para dar tempo ao WPPConnect
        );
        if (qrResponse?.qrcode?.base64Image) {
          qrCode = qrResponse.qrcode.base64Image;
          console.log(`[WhatsApp Status] QR Code obtido com sucesso para ${sessionName}`);
        }
      } catch (qrError) {
        console.warn(`[WhatsApp Status] Erro ao buscar QR Code:`, qrError);
        // ignora — QR pode não estar pronto ainda
      }
    }

    const frontendStatus = mapToFrontendStatus(connectionState);

    return NextResponse.json(
      {
        connected: connectionState === "CONNECTED",
        status: frontendStatus,
        phoneNumber: status?.numberInfo?.id,
        name: status?.numberInfo?.id,
        qrCode: qrCode
          ? qrCode.startsWith("data:")
            ? qrCode
            : `data:image/png;base64,${qrCode}`
          : undefined,
        message: message,
        connectionState, // útil para debug no front (pode remover se quiser)
      },
      { status: 200 }
    );
  } catch (error: any) {
    const errorMessage = error instanceof Error ? error.message : "Erro ao verificar status";
    const errorBody = error?.body || error?.message || "";

    const isDetachedFrame =
      errorMessage.includes("Attempted to use detached Frame") ||
      errorMessage.includes("detached Frame") ||
      String(errorBody).includes("Attempted to use detached Frame") ||
      String(errorBody).includes("detached Frame");

    if (isDetachedFrame) {
      console.warn("[WhatsApp Status] Frame desconectado detectado.");
      return NextResponse.json(
        {
          connected: false,
          status: "disconnected",
          message: "WhatsApp foi desconectado. Por favor, reconecte para continuar.",
        },
        { status: 200 }
      );
    }

    const isTimeout =
      errorMessage.includes("504") ||
      errorMessage.includes("Gateway Time-out") ||
      errorMessage.includes("Gateway Timeout") ||
      errorMessage.includes("TIMEOUT") ||
      errorMessage.toLowerCase().includes("timeout") ||
      String(errorBody).includes("504") ||
      String(errorBody).includes("Gateway");

    if (isTimeout) {
      console.warn("[WhatsApp Status] Timeout/504 detectado.");
      return NextResponse.json(
        {
          connected: false,
          status: "disconnected",
          message: "Timeout ao verificar status. O servidor pode estar sobrecarregado.",
        },
        { status: 200 }
      );
    }

    const isConnectionError =
      errorMessage.includes("ECONNREFUSED") ||
      errorMessage.includes("fetch failed") ||
      errorMessage.includes("WPPConnect não está disponível");

    if (isConnectionError) {
      console.warn("[WhatsApp Status] Erro de conexão com WPPConnect.");
      return NextResponse.json(
        {
          connected: false,
          status: "disconnected",
          message: "Servidor WPPConnect não está disponível. Verifique se está rodando.",
        },
        { status: 200 }
      );
    }

    console.error("[WhatsApp Status] Erro ao verificar status:", error);
    return NextResponse.json(
      {
        connected: false,
        status: "error",
        message: errorMessage,
      },
      { status: 200 }
    );
  }
}
