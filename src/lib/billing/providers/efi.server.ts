import { describeProviderPayload, ProviderApiError } from "./efi-errors";
import { loadEfiConfig } from "./efi-credentials.server";
import {
  GATEWAY_HEADERS,
  signRequest,
  type GatewayCharge,
  type GatewayHealth,
  type GatewayQrCode,
} from "./efi-gateway-protocol";
import type { CheckoutRequest, CheckoutResult, PaymentProvider } from "./types";

/**
 * Efí — único provider brasileiro do TouristTalk (API Pix).
 *
 * O app NÃO conhece Client ID, Client Secret, certificado nem access token da
 * Efí: tudo isso vive só no Efí mTLS Gateway. O app chama três operações
 * fechadas, assinadas por HMAC com proteção contra replay:
 *   POST /v1/pix/charges · GET /v1/pix/charges/{txid} · GET /v1/pix/charges/{txid}/qrcode
 */

function parse(raw: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return raw ? { message: raw.slice(0, 240) } : {};
  }
}

function failure(operation: string, status: number, raw: string, externalId: string | null = null) {
  const d = describeProviderPayload(parse(raw));
  return new ProviderApiError({
    provider: "efi",
    operation,
    httpStatus: status,
    code: d.code,
    title: d.title,
    detail: d.detail,
    chargeId: externalId,
    providerCorrelationId: d.correlationId,
  });
}

async function gatewayCall(
  operation: string,
  method: "GET" | "POST",
  path: string,
  body: unknown = undefined,
  txid: string | null = null,
) {
  const c = await loadEfiConfig();
  if (!c.pixProxyUrl || !c.pixProxyToken) {
    throw failure(
      "pix_proxy",
      503,
      JSON.stringify({
        code: "pix_proxy_not_configured",
        message: "O gateway mTLS da API Pix não está configurado.",
      }),
      txid,
    );
  }
  const payload = body === undefined ? "" : JSON.stringify(body);
  const signed = await signRequest(c.pixProxyToken, { method, path, body: payload });
  const headers = new Headers(signed);
  headers.set(GATEWAY_HEADERS.correlationId, crypto.randomUUID());
  if (payload) headers.set("Content-Type", "application/json");
  const res = await fetch(`${c.pixProxyUrl.replace(/\/+$/, "")}${path}`, {
    method,
    headers,
    ...(payload ? { body: payload } : {}),
  });
  const raw = await res.text();
  if (!res.ok) throw failure(operation, res.status, raw, txid);
  return parse(raw);
}

export async function getGatewayHealth(): Promise<GatewayHealth> {
  return (await gatewayCall("gateway_health", "GET", "/v1/health")) as unknown as GatewayHealth;
}

export async function createPixCharge(req: { txid: string; amountCents: number }) {
  const c = await loadEfiConfig();
  if (!c.pixKey) {
    throw failure(
      "pix_generation",
      503,
      JSON.stringify({ code: "efi_pix_key_not_configured", message: "Chave Pix ausente." }),
      req.txid,
    );
  }
  // Minimização: somente txid + valor + chave. Nome do pacote não sai do TouristTalk.
  return (await gatewayCall(
    "pix_generation",
    "POST",
    "/v1/pix/charges",
    { txid: req.txid, amountCents: Math.floor(req.amountCents), pixKey: c.pixKey },
    req.txid,
  )) as unknown as GatewayCharge;
}

export async function getPixCharge(txid: string) {
  return (await gatewayCall(
    "pix_status",
    "GET",
    `/v1/pix/charges/${encodeURIComponent(txid)}`,
    undefined,
    txid,
  )) as unknown as GatewayCharge;
}

export async function getPixQrCode(txid: string) {
  const qr = (await gatewayCall(
    "pix_qr_code",
    "GET",
    `/v1/pix/charges/${encodeURIComponent(txid)}/qrcode`,
    undefined,
    txid,
  )) as unknown as GatewayQrCode;
  if (!qr.qrcode) throw failure("pix_qr_code", 502, "QR ausente", txid);
  return qr;
}

export async function getChargeStatus(txid: string): Promise<string | null> {
  try {
    return (await getPixCharge(txid)).status ?? null;
  } catch {
    return null;
  }
}

/** txid do recebedor: 32 caracteres alfanuméricos (faixa oficial 26–35). */
function randomTxid() {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 32);
}

function parsePixWebhook(rawBody: string) {
  try {
    const parsed = JSON.parse(rawBody) as { pix?: Array<Record<string, unknown>> };
    const pix = parsed.pix?.[0];
    const txid = typeof pix?.["txid"] === "string" ? pix["txid"] : null;
    const endToEndId = typeof pix?.["endToEndId"] === "string" ? pix["endToEndId"] : null;
    const value = typeof pix?.["valor"] === "string" ? Number(pix["valor"]) : NaN;
    return {
      txid,
      endToEndId,
      eventId: endToEndId ?? txid,
      amountCents: Number.isFinite(value) ? Math.round(value * 100) : null,
    };
  } catch {
    return { txid: null, eventId: null, amountCents: null, endToEndId: null };
  }
}

export const efiProvider: PaymentProvider = {
  id: "efi",

  async isConfigured() {
    const c = await loadEfiConfig();
    return Boolean(c.pixKey && c.pixProxyUrl && c.pixProxyToken);
  },

  async environment() {
    return (await loadEfiConfig()).environment;
  },

  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    if (!(await this.isConfigured())) {
      return {
        checkoutUrl: null,
        externalId: null,
        status: "requires_configuration",
        message: "O Pix via Efí ainda não está habilitado nesta instalação.",
      };
    }
    const txid = req.existingExternalId ?? randomTxid();
    const charge = await createPixCharge({ txid, amountCents: req.amountCents });
    const qr = await getPixQrCode(charge.txid ?? txid);
    const expiration = charge.expiresInSeconds ?? 1800;
    const createdAt = charge.createdAt ? Date.parse(charge.createdAt) : Date.now();
    return {
      checkoutUrl: null,
      externalId: charge.txid ?? txid,
      details: {
        pixCopiaECola: qr.qrcode,
        ...(qr.imagemQrcode ? { pixQrCodeImage: qr.imagemQrcode } : {}),
        pixExpiresAt: new Date(createdAt + expiration * 1000).toISOString(),
        pixLocation: charge.location ?? "",
      },
      status: "pending",
    };
  },

  async verifyWebhook(rawBody, _headers) {
    const pix = parsePixWebhook(rawBody);
    if (!pix.txid || !pix.eventId) return { ok: false, reason: "unsupported_payload" };
    return {
      ok: true,
      eventId: pix.eventId,
      eventType: "pix.received",
      data: {
        txid: pix.txid,
        endToEndId: pix.endToEndId ?? "",
        amountCents: pix.amountCents === null ? "" : String(pix.amountCents),
        currency: "BRL",
      },
    };
  },

  async fetchStatus(externalId) {
    return getChargeStatus(externalId);
  },
};
