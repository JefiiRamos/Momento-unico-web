import { NextResponse } from "next/server";
import { wppConnectClient } from "@/lib/wppconnect-client";
import { getCurrentUserSessionName } from "@/lib/whatsapp-session-helper";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300; // ✅ 5 minutos para permitir criação de sessão e obtenção de QR code

type ApiConnectResponse =
  | { ok: true; qrCode?: string; message: string; creating?: boolean }
  | { ok: false; message: string };

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeState(raw?: string) {
  return (raw || "").toUpperCase();
}

export async function POST() {
  try {
    const sessionNameRaw = await getCurrentUserSessionName();

    if (!sessionNameRaw) {
      return NextResponse.json<ApiConnectResponse>(
        { ok: false, message: "Usuário não autenticado" },
        { status: 401 }
      );
    }

    const sessionName = sessionNameRaw.trim();

    // 1) Antes de criar sessão, checa estado atual para NÃO disparar createSession repetidas vezes
    //    (isso evita “Initializing browser...” em loop e erros como detached frame)
    let currentStatus: any = null;
    try {
      currentStatus = await wppConnectClient.getConnectionStatus(sessionName);
      
      // Se detectar frame desconectado, limpa a sessão para permitir reconexão
      if (currentStatus?.message?.includes('desconectado') || 
          currentStatus?.message?.includes('foi desconectado')) {
        console.warn('[WhatsApp Connect] Frame desconectado detectado. Limpando sessão para reconexão.');
        try {
          await wppConnectClient.disconnectSession(sessionName);
        } catch {
          // Ignora erro ao limpar sessão, continuamos para criar nova
        }
        currentStatus = null; // Força criação de nova sessão
      }
    } catch (error: any) {
      const errorMessage = error?.message || '';
      // Se for erro de frame desconectado, limpa a sessão
      if (errorMessage.includes('detached Frame') || errorMessage.includes('desconectado')) {
        console.warn('[WhatsApp Connect] Erro de frame desconectado detectado. Limpando sessão.');
        try {
          await wppConnectClient.disconnectSession(sessionName);
        } catch {
          // Ignora erro ao limpar sessão
        }
      }
      // se falhar a checagem, seguimos para tentar criar sessão
    }

    const state = normalizeState(currentStatus?.connectionState);
    const alreadyHasQr = !!currentStatus?.qrcode?.base64Image;

    if (state === "CONNECTED") {
      return NextResponse.json<ApiConnectResponse>(
        { ok: true, message: "WhatsApp já está conectado." },
        { status: 200 }
      );
    }

    // Se já está criando ou já tem QR, não chama createSession de novo.
    if (state === "CREATING" || state === "QRCODE" || alreadyHasQr) {
      const qr = currentStatus?.qrcode?.base64Image;
      if (qr) {
        const qrCodeDataUrl = qr.startsWith("data:")
          ? qr
          : `data:image/png;base64,${qr}`;
        return NextResponse.json<ApiConnectResponse>(
          { ok: true, qrCode: qrCodeDataUrl, message: "Escaneie o QR Code com seu WhatsApp" },
          { status: 200 }
        );
      }

      return NextResponse.json<ApiConnectResponse>(
        { ok: true, creating: true, message: "Sessão já está sendo criada. Aguarde o QR Code..." },
        { status: 200 }
      );
    }

    // 2) Só cria sessão se realmente não estiver em creating/qrcode/connected
    try {
      await wppConnectClient.createSession(sessionName);
    } catch (createError: any) {
      const createErrorMessage = createError?.message || '';
      
      // Se já está criando, não é erro
      if (createErrorMessage.includes('já está sendo criada') || 
          createErrorMessage.includes('already being created')) {
        return NextResponse.json<ApiConnectResponse>(
          { ok: true, creating: true, message: "Sessão já está sendo criada. Aguarde o QR Code..." },
          { status: 200 }
        );
      }
      
      // Se for erro de timeout ou conexão, retorna creating para o frontend fazer polling
      if (createErrorMessage.includes('timeout') || 
          createErrorMessage.includes('TIMEOUT') ||
          createErrorMessage.includes('504')) {
        console.warn('[WhatsApp Connect] Timeout ao criar sessão. Retornando creating para polling.');
        return NextResponse.json<ApiConnectResponse>(
          { ok: true, creating: true, message: "Sessão sendo criada; o QR Code aparecerá em breve." },
          { status: 200 }
        );
      }
      
      // Outros erros, propaga
      throw createError;
    }

    // Aguarda um pouco para a sessão iniciar
    await sleep(1000);

    // 3) Tenta obter QR Code rapidamente (2 tentativas apenas, frontend faz polling)
    let qrResponse: any = null;

    for (let i = 0; i < 2; i++) {
      await sleep(1000);

      try {
        // Tenta obter do endpoint getqrcode
        const qr = await wppConnectClient.getQRCode(sessionName);
        if (qr?.qrcode?.base64Image) {
          qrResponse = qr;
          break;
        }
      } catch {
        // ignora e tenta status
      }

      try {
        const st = await wppConnectClient.getConnectionStatus(sessionName);

        const stState = normalizeState(st?.connectionState);
        if (stState === "CONNECTED") {
          return NextResponse.json<ApiConnectResponse>(
            { ok: true, message: "WhatsApp conectado com sucesso." },
            { status: 200 }
          );
        }

        if (st?.qrcode?.base64Image) {
          qrResponse = st;
          break;
        }
      } catch {
        // ignora - frontend fará polling
      }
    }

    if (qrResponse?.qrcode?.base64Image) {
      const base64 = qrResponse.qrcode.base64Image;
      const qrCodeDataUrl = base64.startsWith("data:")
        ? base64
        : `data:image/png;base64,${base64}`;

      return NextResponse.json<ApiConnectResponse>(
        { ok: true, qrCode: qrCodeDataUrl, message: "Escaneie o QR Code com seu WhatsApp" },
        { status: 200 }
      );
    }

    // Retorna imediatamente para frontend fazer polling (mais rápido)
    return NextResponse.json<ApiConnectResponse>(
      { ok: true, creating: true, message: "Aguarde, QR Code sendo gerado..." },
      { status: 200 }
    );
  } catch (error: any) {
    const errorMessage = error instanceof Error ? error.message : "Erro ao iniciar conexão com WhatsApp";
    const errorBody = error?.body || error?.message || "";

    // Detecta erro de frame desconectado
    const isDetachedFrame = 
      errorMessage.includes("Attempted to use detached Frame") ||
      errorMessage.includes("detached Frame") ||
      errorBody.includes("Attempted to use detached Frame") ||
      errorBody.includes("detached Frame");

    if (isDetachedFrame) {
      console.warn("[WhatsApp Connect] Frame desconectado detectado. Tentando limpar sessão e reconectar.");
      try {
        const sessionNameRaw = await getCurrentUserSessionName();
        if (sessionNameRaw) {
          await wppConnectClient.disconnectSession(sessionNameRaw.trim());
        }
      } catch {
        // Ignora erro ao limpar sessão
      }
      
      return NextResponse.json<ApiConnectResponse>(
        { ok: false, message: "WhatsApp foi desconectado. Por favor, tente conectar novamente." },
        { status: 200 }
      );
    }

    // ✅ Detecta erro "WPP is not defined" ou "Invalid WID" ou "sendIq called before startComms"
    const errorString = JSON.stringify(error || {});
    const isWppNotReady = 
      errorMessage.includes("WPP is not defined") ||
      errorMessage.includes("Invalid WID") ||
      errorMessage.includes("sendIq called before startComms") ||
      errorMessage.includes("sendiq called before startComms") ||
      errorBody.includes("WPP is not defined") ||
      errorBody.includes("Invalid WID") ||
      errorBody.includes("sendIq called before startComms") ||
      errorBody.includes("sendiq called before startComms") ||
      errorString.includes("WPP is not defined") ||
      errorString.includes("Invalid WID") ||
      errorString.includes("sendIq called before startComms") ||
      errorString.includes("sendiq called before startComms");

    // ✅ Tratamento para erros de WPP não pronto ou comms não inicializado
    if (isWppNotReady) {
      console.warn("[WhatsApp Connect] WPP ainda não está pronto. Aguarde alguns segundos e tente novamente.");
      // Retorna 200 em vez de 500 para não quebrar o frontend
      // O frontend pode tentar novamente automaticamente
      return NextResponse.json<ApiConnectResponse>(
        { ok: true, creating: true, message: "WhatsApp ainda está inicializando. Aguarde alguns segundos..." },
        { status: 200 }
      );
    }

    // ✅ Detecta erro de timeout (504 Gateway Timeout)
    const isTimeout = 
      errorMessage.includes("504") ||
      errorMessage.includes("Gateway Timeout") ||
      errorMessage.includes("timeout") ||
      errorMessage.includes("TIMEOUT") ||
      errorBody.includes("504") ||
      errorBody.includes("Gateway Timeout") ||
      errorBody.includes("timeout") ||
      errorBody.includes("TIMEOUT");

    if (isTimeout) {
      console.warn("[WhatsApp Connect] Timeout detectado. Retornando creating para o frontend fazer polling.");
      return NextResponse.json<ApiConnectResponse>(
        { ok: true, creating: true, message: "Sessão sendo criada; o QR Code aparecerá em breve. Aguarde..." },
        { status: 200 }
      );
    }

    console.error("Erro ao conectar:", error);

    // Não retornar 500 para estados transitórios do WPPConnect; mas aqui é erro “real”
    return NextResponse.json<ApiConnectResponse>(
      { ok: false, message: errorMessage },
      { status: 500 }
    );
  }
}
