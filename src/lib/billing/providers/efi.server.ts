import type { CheckoutRequest, CheckoutResult, PaymentProvider } from "./types";

/**
 * Efí Bank — cobrança Pix dos comerciantes brasileiros pela PagCar.
 *
 * Usa a API de Cobranças (cobrancas.api.efipay.com.br), que aceita OAuth2
 * client_credentials sem certificado mTLS (a API Pix nativa exigiria
 * certificado, incompatível com o runtime serverless).
 *
 * Credenciais (client id/secret, chave Pix, secret de webhook) ficam apenas
 * em variáveis de ambiente do servidor.
 */
function credentials() {
  return {
    clientId: process.env["EFI_CLIENT_ID"],
    clientSecret: process.env["EFI_CLIENT_SECRET"],
    pixKey: process.env["EFI_PIX_KEY"],
    baseUrl: process.env["EFI_BASE_URL"] ?? "https://cobrancas.api.efipay.com.br",
    webhookUrl:
      process.env["EFI_NOTIFICATION_URL"] ?? "https://babel-qr.lovable.app/api/public/webhooks/efi",
  };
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
  if (!res.ok || !token) throw new Error(`efi_auth_failed:${res.status}:${raw.slice(0, 80)}`);
  return token;
}

function parseProviderResponse(raw: string) {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function providerFailure(step: string, status: number, raw: string) {
  const parsed = parseProviderResponse(raw);
  const detail = String(
    parsed["error_description"] ?? parsed["mensagem"] ?? parsed["message"] ?? "",
  )
    .replace(/[\r\n]+/g, " ")
    .slice(0, 100);
  return new Error(`efi_${step}_failed:${status}${detail ? `:${detail}` : ""}`);
}

function parseNotificationBody(rawBody: string): {
  notification?: string;
  pix?: Array<{ txid?: string; endToEndId?: string }>;
} {
  try {
    const parsed = JSON.parse(rawBody) as {
      notification?: string;
      pix?: Array<{ txid?: string; endToEndId?: string }>;
    };
    return parsed;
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
    return Boolean(c.clientId && c.clientSecret && c.pixKey);
  },

  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    const c = credentials();
    if (!this.isConfigured()) {
      return {
        checkoutUrl: null,
        externalId: null,
        status: "requires_configuration",
        message: "Cobrança via Pix ainda não está habilitada nesta instalação.",
      };
    }

    const token = await getAccessToken();

    // 1) Cria a cobrança (valor em centavos). custom_id carrega a correlação
    //    e notification_url aponta para o nosso webhook assinado.
    const chargeRes = await fetch(`${c.baseUrl}/v1/charge`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ name: `Talk Global ${req.planName}`, value: req.amountCents, amount: 1 }],
        metadata: {
          custom_id: req.correlationId,
          notification_url: c.webhookUrl,
        },
      }),
    });
    const chargeRaw = await chargeRes.text();
    const charge = parseProviderResponse(chargeRaw) as {
      code?: number;
      data?: { charge_id?: number };
    };
    if (!chargeRes.ok || charge.code !== 200 || !charge.data?.charge_id) {
      throw providerFailure("charge", chargeRes.status, chargeRaw);
    }
    const chargeId = charge.data.charge_id;

    // 2) Define Pix como forma de pagamento. A chave é opcional (a Efí usa a
    //    chave padrão da conta); algumas contas rejeitam o campo "chave".
    type PixData = {
      qrcode?: string;
      imagem_qrcode?: string;
      qr_code?: string;
      qr_code_image?: string;
      pix_copia_e_cola?: string;
      link?: string;
      pix?: { qrcode?: string; qrcode_image?: string; imagem_qrcode?: string; pix_copia_e_cola?: string };
    };

    const bodies: Array<Record<string, unknown>> = [
      { payment: { pix: {} } },
      ...(c.pixKey ? [{ payment: { pix: { chave: c.pixKey } } }] : []),
    ];

    let pixCode: string | undefined;
    let pixImage: string | undefined;
    let lastStatus = 0;
    let lastRaw = "";

    for (const body of bodies) {
      const pixRes = await fetch(`${c.baseUrl}/v1/charge/${chargeId}/pay`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const pixRaw = await pixRes.text();
      const pix = parseProviderResponse(pixRaw) as { code?: number; data?: PixData };
      const d = pix.data;
      pixCode =
        d?.pix_copia_e_cola ??
        d?.qrcode ??
        d?.qr_code ??
        d?.pix?.pix_copia_e_cola ??
        d?.pix?.qrcode;
      pixImage =
        d?.imagem_qrcode ?? d?.qr_code_image ?? d?.pix?.imagem_qrcode ?? d?.pix?.qrcode_image;
      if (pixRes.ok && pix.code === 200 && pixCode) break;
      pixCode = undefined;
      lastStatus = pixRes.status;
      lastRaw = pixRaw;
    }

    if (!pixCode) throw providerFailure("pix", lastStatus, lastRaw);


    return {
      checkoutUrl: null,
      externalId: String(chargeId),
      details: {
        pixCopiaECola: pixCode,
        ...(pixImage ? { pixQrCodeImage: pixImage } : {}),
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
    // O callback oficial pode ser JSON ou application/x-www-form-urlencoded.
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
};
