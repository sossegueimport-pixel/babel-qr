import { describeProviderPayload, ProviderApiError } from "./efi-errors";
import type { CheckoutRequest, CheckoutResult, PaymentProvider } from "./types";

/**
 * Efí Bank — cobrança Pix dos comerciantes brasileiros.
 *
 * Usa a API de Cobranças (cobrancas.api.efipay.com.br), que aceita OAuth2
 * client_credentials sem certificado mTLS (a API Pix nativa /v2/cob exigiria
 * certificado, incompatível com o runtime serverless).
 *
 * Fluxo em etapas separadas e observáveis:
 *   createCharge()    → POST /v1/charge          (cria a cobrança)
 *   createPixCharge() → POST /v1/charge/:id/pay  (associa Pix à cobrança)
 *   getPixQrCode()    → extrai copia-e-cola/imagem da resposta acima
 *   getChargeStatus() → GET  /v1/charge/:id      (consulta status real)
 *   verifyWebhook()/resolveNotification() → confirmação assíncrona
 *
 * Credenciais ficam apenas em variáveis de ambiente do servidor e nunca
 * atravessam o boundary de resposta.
 */
function credentials() {
  const appUrl = process.env["NEXT_PUBLIC_APP_URL"] ?? "https://touristtalk.com.br";
  return {
    clientId: process.env["EFI_CLIENT_ID"],
    clientSecret: process.env["EFI_CLIENT_SECRET"],
    pixKey: process.env["EFI_PIX_KEY"],
    baseUrl: process.env["EFI_BASE_URL"] ?? "https://cobrancas.api.efipay.com.br",
    environment: process.env["EFI_ENVIRONMENT"] ?? "production",
    webhookUrl: process.env["EFI_NOTIFICATION_URL"] ?? `${appUrl}/api/public/webhooks/efi`,
  };
}

function parseProviderResponse(raw: string) {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return raw ? { message: raw.slice(0, 240) } : {};
  }
}

function failure(operation: string, status: number, raw: string, chargeId: string | null = null) {
  const described = describeProviderPayload(parseProviderResponse(raw));
  return new ProviderApiError({
    provider: "efi",
    operation,
    httpStatus: status,
    code: described.code,
    title: described.title,
    detail: described.detail,
    chargeId,
    providerCorrelationId: described.correlationId,
  });
}

async function getAccessToken(): Promise<string> {
  const c = credentials();
  const res = await fetch(`${c.baseUrl}/v1/authorize`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${c.clientId}:${c.clientSecret}`)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ grant_type: "client_credentials" }),
  });
  const raw = await res.text();
  let token: string | undefined;
  try {
    token = (JSON.parse(raw) as { access_token?: string }).access_token;
  } catch {
    /* resposta não-JSON (ex.: "unauthorized") */
  }
  if (!res.ok || !token) throw failure("authorize", res.status, raw);
  return token;
}

type PixData = {
  qrcode?: string;
  imagem_qrcode?: string;
  qr_code?: string;
  qr_code_image?: string;
  pix_copia_e_cola?: string;
  link?: string;
  pix?: {
    qrcode?: string;
    qrcode_image?: string;
    imagem_qrcode?: string;
    pix_copia_e_cola?: string;
  };
};

/** Extrai copia-e-cola e imagem do payload de Pix, independente do formato. */
export function getPixQrCode(data: PixData | undefined): {
  code: string | null;
  image: string | null;
} {
  const code =
    data?.pix_copia_e_cola ??
    data?.qrcode ??
    data?.qr_code ??
    data?.pix?.pix_copia_e_cola ??
    data?.pix?.qrcode ??
    null;
  const image =
    data?.imagem_qrcode ??
    data?.qr_code_image ??
    data?.pix?.imagem_qrcode ??
    data?.pix?.qrcode_image ??
    null;
  return { code, image };
}

/** Etapa 1 — cria a cobrança na Efí e devolve o charge_id. */
export async function createCharge(
  token: string,
  req: { planName: string; amountCents: number; correlationId: string },
): Promise<string> {
  const c = credentials();
  const res = await fetch(`${c.baseUrl}/v1/charge`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [
        { name: `TouristTalk ${req.planName}`.slice(0, 255), value: req.amountCents, amount: 1 },
      ],
      metadata: { custom_id: req.correlationId, notification_url: c.webhookUrl },
    }),
  });
  const raw = await res.text();
  const parsed = parseProviderResponse(raw) as { code?: number; data?: { charge_id?: number } };
  if (!res.ok || parsed.code !== 200 || !parsed.data?.charge_id) {
    throw failure("charge_creation", res.status, raw);
  }
  return String(parsed.data.charge_id);
}

/** Etapa 2 — associa o Pix a uma cobrança JÁ existente (não cria outra cobrança). */
export async function createPixCharge(
  token: string,
  chargeId: string,
): Promise<{ code: string; image: string | null }> {
  const c = credentials();
  // A chave é opcional (a Efí usa a chave padrão da conta); algumas contas
  // recusam o campo "chave". Tentamos sem e, se falhar, com a chave.
  const bodies: Array<Record<string, unknown>> = [
    { payment: { pix: {} } },
    ...(c.pixKey ? [{ payment: { pix: { chave: c.pixKey } } }] : []),
  ];

  let lastStatus = 0;
  let lastRaw = "";
  for (const body of bodies) {
    const res = await fetch(`${c.baseUrl}/v1/charge/${chargeId}/pay`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const raw = await res.text();
    const parsed = parseProviderResponse(raw) as { code?: number; data?: PixData };
    const pix = getPixQrCode(parsed.data);
    if (res.ok && parsed.code === 200 && pix.code) return { code: pix.code, image: pix.image };
    lastStatus = res.status;
    lastRaw = raw;
  }
  throw failure("pix_generation", lastStatus, lastRaw, chargeId);
}

/** Etapa 4 — consulta o status real da cobrança na Efí. */
export async function getChargeStatus(chargeId: string): Promise<string | null> {
  const c = credentials();
  const token = await getAccessToken();
  const res = await fetch(`${c.baseUrl}/v1/charge/${chargeId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const raw = await res.text();
  const parsed = parseProviderResponse(raw) as {
    code?: number;
    data?: { status?: string };
  };
  if (!res.ok || parsed.code !== 200) return null;
  return parsed.data?.status ?? null;
}

function parseNotificationBody(rawBody: string): {
  notification?: string;
  pix?: Array<{ txid?: string; endToEndId?: string }>;
} {
  try {
    return JSON.parse(rawBody) as {
      notification?: string;
      pix?: Array<{ txid?: string; endToEndId?: string }>;
    };
  } catch {
    const form = new URLSearchParams(rawBody);
    const notification = form.get("notification");
    return notification ? { notification } : {};
  }
}

export const efiProvider: PaymentProvider = {
  id: "efi",

  isConfigured() {
    const c = credentials();
    return Boolean(c.clientId && c.clientSecret);
  },

  environment() {
    return credentials().environment;
  },

  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    if (!this.isConfigured()) {
      return {
        checkoutUrl: null,
        externalId: null,
        status: "requires_configuration",
        message: "Cobrança via Pix ainda não está habilitada nesta instalação.",
      };
    }

    const token = await getAccessToken();

    // Idempotência: reaproveita a cobrança já criada para esta tentativa,
    // em vez de gerar 1056601594, 1056601595, ... a cada novo clique.
    const chargeId =
      req.existingExternalId ??
      (await createCharge(token, {
        planName: req.planName,
        amountCents: req.amountCents,
        correlationId: req.correlationId,
      }));

    const pix = await createPixCharge(token, chargeId);

    return {
      checkoutUrl: null,
      externalId: chargeId,
      details: {
        pixCopiaECola: pix.code,
        ...(pix.image ? { pixQrCodeImage: pix.image } : {}),
      },
      status: "pending",
    };
  },

  async verifyWebhook(rawBody, headers) {
    const secret = process.env["EFI_WEBHOOK_SECRET"];
    const provided = headers.get("x-efi-signature") ?? headers.get("x-webhook-token") ?? "";
    if (provided) {
      if (!secret || provided.length !== secret.length)
        return { ok: false, reason: "invalid_signature" };
      let diff = 0;
      for (let i = 0; i < secret.length; i += 1)
        diff |= secret.charCodeAt(i) ^ provided.charCodeAt(i);
      if (diff !== 0) return { ok: false, reason: "invalid_signature" };
    }

    // API de Cobranças envia { notification: "<token>" } — a confirmação do
    // pagamento é consultada com OAuth na própria Efí, que autentica o evento.
    const body = parseNotificationBody(rawBody);
    if (body.notification && /^[a-zA-Z0-9-]{12,120}$/.test(body.notification)) {
      return {
        ok: true,
        eventId: body.notification,
        eventType: "charge.paid",
        data: { notificationToken: body.notification },
      };
    }
    const pix = body.pix?.[0];
    if (!pix?.txid) return { ok: false, reason: "unsupported_payload" };
    return {
      ok: true,
      eventId: pix.endToEndId ?? pix.txid,
      eventType: "pix.received",
      data: { txid: pix.txid },
    };
  },

  /** Resolve o token de notificação da API de Cobranças em charge_id pago. */
  async resolveNotification(notificationToken: string) {
    const token = await getAccessToken();
    const c = credentials();
    const res = await fetch(`${c.baseUrl}/v1/notification/${notificationToken}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = (await res.json()) as {
      code?: number;
      data?: Array<{
        type?: string;
        identifiers?: { charge_id?: number };
        status?: { current?: string };
      }>;
    };
    if (!res.ok || json.code !== 200) return null;
    for (const item of json.data ?? []) {
      if (
        item.type === "charge" &&
        item.identifiers?.charge_id &&
        item.status?.current === "paid"
      ) {
        return String(item.identifiers.charge_id);
      }
    }
    return null;
  },

  async fetchStatus(externalId: string) {
    return getChargeStatus(externalId);
  },
};
