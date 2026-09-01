import { describeProviderPayload, ProviderApiError } from "./efi-errors";
import { loadEfiConfig } from "./efi-credentials.server";
import type { CheckoutRequest, CheckoutResult, PaymentProvider } from "./types";

/**
 * Efí — único provider brasileiro do TouristTalk.
 *
 * Este módulo implementa exclusivamente a API Pix nativa. O proxy mTLS é
 * obrigatório porque o runtime da aplicação não consegue apresentar certificado
 * cliente na conexão TLS. O proxy deve encaminhar as requisições para a Efí e
 * manter o certificado/chave privada fora da aplicação e do navegador.
 *
 * Fluxo: POST /oauth/token → PUT /v2/cob/{txid} → GET /v2/loc/{id}/qrcode.
 */

type ProviderObject = Record<string, unknown>;

type PixCharge = {
  txid?: string;
  status?: string;
  calendario?: { expiracao?: number; criacao?: string };
  valor?: { original?: string; modalidadeAlteracao?: number };
  chave?: string;
  loc?: { id?: number; location?: string; tipoCob?: string };
  location?: string;
};

function parseProviderResponse(raw: string): ProviderObject {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as ProviderObject) : {};
  } catch {
    return raw ? { message: raw.slice(0, 240) } : {};
  }
}

function failure(operation: string, status: number, raw: string, externalId: string | null = null) {
  const described = describeProviderPayload(parseProviderResponse(raw));
  return new ProviderApiError({
    provider: "efi",
    operation,
    httpStatus: status,
    code: described.code,
    title: described.title,
    detail: described.detail,
    chargeId: externalId,
    providerCorrelationId: described.correlationId,
  });
}

function trimBase(value: string) {
  return value.replace(/\/+$/, "");
}

async function pixFetch(path: string, init: RequestInit = {}) {
  const config = await loadEfiConfig();
  if (!config.pixProxyUrl) {
    throw failure(
      "pix_proxy",
      503,
      JSON.stringify({
        code: "pix_proxy_not_configured",
        message: "O proxy mTLS da API Pix não está configurado.",
      }),
    );
  }

  const headers = new Headers(init.headers);
  if (config.pixProxyToken) headers.set("x-touristtalk-proxy-token", config.pixProxyToken);
  return fetch(`${trimBase(config.pixProxyUrl)}${path}`, { ...init, headers });
}

async function getAccessToken(): Promise<string> {
  const c = await loadEfiConfig();
  if (!c.clientId || !c.clientSecret) {
    throw failure(
      "authorize",
      503,
      JSON.stringify({ code: "efi_credentials_not_configured", message: "Credenciais ausentes." }),
    );
  }

  const res = await pixFetch("/oauth/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${c.clientId}:${c.clientSecret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const raw = await res.text();
  const parsed = parseProviderResponse(raw) as { access_token?: string };
  if (!res.ok || !parsed.access_token) throw failure("authorize", res.status, raw);
  return parsed.access_token;
}

function randomTxid() {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 32);
}

function amountString(amountCents: number) {
  return (Math.max(0, Math.floor(amountCents)) / 100).toFixed(2);
}

/** Cria uma cobrança imediata Pix com txid do recebedor. */
export async function createPixCharge(
  token: string,
  req: { txid: string; amountCents: number; planName: string },
): Promise<PixCharge> {
  const c = await loadEfiConfig();
  if (!c.pixKey) {
    throw failure(
      "pix_generation",
      503,
      JSON.stringify({ code: "efi_pix_key_not_configured", message: "Chave Pix ausente." }),
      req.txid,
    );
  }

  const res = await pixFetch(`/v2/cob/${encodeURIComponent(req.txid)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      calendario: { expiracao: 1800 },
      valor: { original: amountString(req.amountCents) },
      chave: c.pixKey,
      solicitacaoPagador: `TouristTalk — ${req.planName}`.slice(0, 140),
    }),
  });
  const raw = await res.text();
  const parsed = parseProviderResponse(raw) as PixCharge;
  if (!res.ok || !parsed.txid || !parsed.loc?.id) {
    throw failure("pix_generation", res.status, raw, req.txid);
  }
  return parsed;
}

/** Obtém o payload copia-e-cola e a imagem do QR pela location oficial. */
export async function getPixQrCode(
  token: string,
  locationId: number,
  txid: string,
): Promise<{ code: string; image: string | null }> {
  const res = await pixFetch(`/v2/loc/${encodeURIComponent(String(locationId))}/qrcode`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const raw = await res.text();
  const parsed = parseProviderResponse(raw) as {
    qrcode?: string;
    imagemQrcode?: string;
  };
  if (!res.ok || !parsed.qrcode) throw failure("pix_qr_code", res.status, raw, txid);
  return { code: parsed.qrcode, image: parsed.imagemQrcode ?? null };
}

export async function getChargeStatus(txid: string): Promise<string | null> {
  const token = await getAccessToken();
  const res = await pixFetch(`/v2/cob/${encodeURIComponent(txid)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const raw = await res.text();
  if (!res.ok) return null;
  return (parseProviderResponse(raw) as PixCharge).status ?? null;
}

function parsePixWebhook(rawBody: string): {
  txid: string | null;
  eventId: string | null;
  amountCents: number | null;
  endToEndId: string | null;
} {
  try {
    const parsed = JSON.parse(rawBody) as { pix?: Array<Record<string, unknown>> };
    const pix = parsed.pix?.[0];
    const txid = typeof pix?.["txid"] === "string" ? pix["txid"] : null;
    const endToEndId =
      typeof pix?.["endToEndId"] === "string" ? pix["endToEndId"] : null;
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
    return Boolean(c.clientId && c.clientSecret && c.pixKey && c.pixProxyUrl);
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

    const token = await getAccessToken();
    const txid = req.existingExternalId ?? randomTxid();
    const charge = await createPixCharge(token, {
      txid,
      amountCents: req.amountCents,
      planName: req.planName,
    });
    const locationId = charge.loc?.id;
    if (!locationId) throw failure("pix_qr_code", 502, "Location ausente na resposta da Efí", txid);
    const qr = await getPixQrCode(token, locationId, txid);
    const expiration = charge.calendario?.expiracao ?? 1800;
    const createdAt = charge.calendario?.criacao ? Date.parse(charge.calendario.criacao) : Date.now();

    return {
      checkoutUrl: null,
      externalId: charge.txid ?? txid,
      details: {
        pixCopiaECola: qr.code,
        ...(qr.image ? { pixQrCodeImage: qr.image } : {}),
        pixExpiresAt: new Date(createdAt + expiration * 1000).toISOString(),
        pixLocation: charge.loc?.location ?? charge.location ?? "",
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
