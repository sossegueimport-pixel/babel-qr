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
    webhookUrl: process.env["EFI_NOTIFICATION_URL"] ?? "https://babel-qr.lovable.app/api/public/webhooks/efi",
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
    const charge = (await chargeRes.json()) as {
      code?: number;
      data?: { charge_id?: number };
    };
    if (!chargeRes.ok || charge.code !== 200 || !charge.data?.charge_id) {
      throw new Error("efi_charge_failed");
    }
    const chargeId = charge.data.charge_id;

    // 2) Vincula o Pix à cobrança → retorna copia-e-cola e QR Code.
    const pixRes = await fetch(`${c.baseUrl}/v1/charge/${chargeId}/pix`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const pix = (await pixRes.json()) as {
      code?: number;
      data?: { qr_code?: string; qr_code_image?: string };
    };
    if (!pixRes.ok || pix.code !== 200 || !pix.data?.qr_code) {
      throw new Error("efi_pix_failed");
    }

    return {
      checkoutUrl: null,
      externalId: String(chargeId),
      details: {
        pixCopiaECola: pix.data.qr_code,
        ...(pix.data.qr_code_image ? { pixQrCodeImage: pix.data.qr_code_image } : {}),
      },
      status: "pending",
    };
  },

  async verifyWebhook(rawBody, headers) {
    const secret = process.env["EFI_WEBHOOK_SECRET"];
    if (!secret) return { ok: false, reason: "webhook_secret_missing" };
    const provided = headers.get("x-efi-signature") ?? headers.get("x-webhook-token") ?? "";
    if (provided.length !== secret.length) return { ok: false, reason: "invalid_signature" };
    let diff = 0;
    for (let i = 0; i < secret.length; i += 1) diff |= secret.charCodeAt(i) ^ provided.charCodeAt(i);
    if (diff !== 0) return { ok: false, reason: "invalid_signature" };

    // API de Cobranças envia { notification: "<token>" } — a confirmação do
    // pagamento é consultada em seguida. Também aceitamos payload Pix nativo.
    const body = JSON.parse(rawBody) as {
      notification?: string;
      pix?: Array<{ txid?: string; endToEndId?: string }>;
    };
    if (body.notification) {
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
      data?: Array<{ type?: string; identifiers?: { charge_id?: number }; status?: { current?: string } }>;
    };
    if (!res.ok || json.code !== 200) return null;
    for (const item of json.data ?? []) {
      if (item.type === "charge" && item.identifiers?.charge_id && item.status?.current === "paid") {
        return String(item.identifiers.charge_id);
      }
    }
    return null;
  },
};
