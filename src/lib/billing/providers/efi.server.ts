import type { CheckoutRequest, CheckoutResult, PaymentProvider } from "./types";

/**
 * Efí Bank (Pix) — cobrança dos comerciantes brasileiros pela PagCar.
 * Credenciais (client id/secret, certificado, chave Pix, secret de webhook)
 * ficam apenas em variáveis de ambiente do servidor.
 */
function credentials() {
  return {
    clientId: process.env["EFI_CLIENT_ID"],
    clientSecret: process.env["EFI_CLIENT_SECRET"],
    pixKey: process.env["EFI_PIX_KEY"],
    baseUrl: process.env["EFI_BASE_URL"] ?? "https://pix.api.efipay.com.br",
  };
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

    const tokenRes = await fetch(`${c.baseUrl}/oauth/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${c.clientId}:${c.clientSecret}`)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ grant_type: "client_credentials" }),
    });
    if (!tokenRes.ok) throw new Error("efi_auth_failed");
    const token = ((await tokenRes.json()) as { access_token?: string }).access_token;
    if (!token) throw new Error("efi_auth_failed");

    const chargeRes = await fetch(`${c.baseUrl}/v2/cob`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        calendario: { expiracao: 3600 },
        valor: { original: (req.amountCents / 100).toFixed(2) },
        chave: c.pixKey,
        solicitacaoPagador: `Talk Global ${req.planName}`,
        infoAdicionais: [
          { nome: "merchant_id", valor: req.merchantId },
          { nome: "correlation_id", valor: req.correlationId },
        ],
      }),
    });
    if (!chargeRes.ok) throw new Error("efi_charge_failed");
    const charge = (await chargeRes.json()) as {
      txid?: string;
      pixCopiaECola?: string;
      loc?: { id?: number };
    };

    return {
      checkoutUrl: null,
      externalId: charge.txid ?? null,
      details: charge.pixCopiaECola ? { pixCopiaECola: charge.pixCopiaECola } : {},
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

    const body = JSON.parse(rawBody) as { pix?: Array<{ txid?: string; endToEndId?: string; horario?: string }> };
    const pix = body.pix?.[0];
    if (!pix?.txid) return { ok: false, reason: "unsupported_payload" };
    return {
      ok: true,
      eventId: pix.endToEndId ?? pix.txid,
      eventType: "pix.received",
      data: { txid: pix.txid, horario: pix.horario ?? new Date().toISOString() },
    };
  },
};
