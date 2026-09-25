/**
 * Protocolo TouristTalk → Efí mTLS Gateway (fonte única, compartilhada pelos dois lados).
 *
 * Puro WebCrypto: roda no Worker do app e no Node do gateway. Não contém
 * segredos, só a forma canônica de assinar e verificar uma requisição.
 *
 * Assinatura: HMAC-SHA256(secret, METHOD \n PATH \n TIMESTAMP \n REQUEST_ID \n SHA256(BODY))
 */

export const GATEWAY_HEADERS = {
  timestamp: "x-tt-timestamp",
  requestId: "x-tt-request-id",
  signature: "x-tt-signature",
  correlationId: "x-tt-correlation-id",
} as const;

/** Janela de validade da assinatura (anti-replay junto com o requestId). */
export const SIGNATURE_WINDOW_MS = 5 * 60 * 1000;

/** Operações fechadas. Não existe rota genérica nem URL arbitrária. */
export const GATEWAY_ROUTES = {
  health: { method: "GET", path: "/v1/health" },
  createCharge: { method: "POST", path: "/v1/pix/charges" },
  getCharge: { method: "GET", pattern: /^\/v1\/pix\/charges\/([A-Za-z0-9]{26,35})$/ },
  getQrCode: { method: "GET", pattern: /^\/v1\/pix\/charges\/([A-Za-z0-9]{26,35})\/qrcode$/ },
} as const;

/** txid da API Pix: 26 a 35 caracteres alfanuméricos. */
export const TXID_RE = /^[A-Za-z0-9]{26,35}$/;

export type CreateChargeInput = { txid: string; amountCents: number; pixKey: string };

export type GatewayHealth = {
  environment: "homologation" | "production";
  credentialsConfigured: boolean;
  certificateLoaded: boolean;
};
export type GatewayCharge = {
  txid: string;
  status: string | null;
  amountCents: number | null;
  location: string | null;
  createdAt: string | null;
  expiresInSeconds: number | null;
};
export type GatewayQrCode = { qrcode: string; imagemQrcode: string | null };

const encoder = new TextEncoder();

function toHex(buf: ArrayBuffer) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(body: string) {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(body)));
}

export async function canonicalString(p: {
  method: string;
  path: string;
  timestamp: string;
  requestId: string;
  body: string;
}) {
  return [p.method.toUpperCase(), p.path, p.timestamp, p.requestId, await sha256Hex(p.body)].join(
    "\n",
  );
}

export async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

/** Comparação em tempo constante (independente de onde a diferença ocorre). */
export function constantTimeEqual(a: string, b: string) {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export async function signRequest(
  secret: string,
  p: { method: string; path: string; body: string; now?: number; requestId?: string },
) {
  const timestamp = String(p.now ?? Date.now());
  const requestId = p.requestId ?? crypto.randomUUID();
  const signature = await hmacHex(
    secret,
    await canonicalString({ method: p.method, path: p.path, timestamp, requestId, body: p.body }),
  );
  return {
    [GATEWAY_HEADERS.timestamp]: timestamp,
    [GATEWAY_HEADERS.requestId]: requestId,
    [GATEWAY_HEADERS.signature]: signature,
  };
}

export type VerifyResult =
  | { ok: true; requestId: string }
  | { ok: false; reason: "missing_headers" | "stale_timestamp" | "replay" | "bad_signature" };

/**
 * Verifica assinatura + janela + reuso de requestId. `seen` é o registro de
 * nonces do gateway (em memória): devolve true se o id já foi usado.
 */
export async function verifyRequest(
  secret: string,
  p: {
    method: string;
    path: string;
    body: string;
    headers: { get(name: string): string | null };
    now?: number;
    seen: (requestId: string, expiresAt: number) => boolean;
  },
): Promise<VerifyResult> {
  const timestamp = p.headers.get(GATEWAY_HEADERS.timestamp);
  const requestId = p.headers.get(GATEWAY_HEADERS.requestId);
  const signature = p.headers.get(GATEWAY_HEADERS.signature);
  if (!timestamp || !requestId || !signature || !/^[A-Za-z0-9-]{8,64}$/.test(requestId)) {
    return { ok: false, reason: "missing_headers" };
  }
  const now = p.now ?? Date.now();
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > SIGNATURE_WINDOW_MS) {
    return { ok: false, reason: "stale_timestamp" };
  }
  const expected = await hmacHex(
    secret,
    await canonicalString({ method: p.method, path: p.path, timestamp, requestId, body: p.body }),
  );
  if (!constantTimeEqual(expected, signature)) return { ok: false, reason: "bad_signature" };
  // Registrado só após assinatura válida, para que lixo não encha o cache.
  if (p.seen(requestId, ts + SIGNATURE_WINDOW_MS)) return { ok: false, reason: "replay" };
  return { ok: true, requestId };
}

/** Schema fechado da criação: rejeita campos desconhecidos. */
export function parseCreateCharge(raw: unknown): CreateChargeInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const keys = Object.keys(obj).sort().join(",");
  if (keys !== "amountCents,pixKey,txid") return null;
  const { txid, amountCents, pixKey } = obj;
  if (typeof txid !== "string" || !TXID_RE.test(txid)) return null;
  if (typeof amountCents !== "number" || !Number.isInteger(amountCents)) return null;
  if (amountCents < 1 || amountCents > 10_000_000) return null;
  if (typeof pixKey !== "string" || pixKey.length < 3 || pixKey.length > 77) return null;
  return { txid, amountCents, pixKey };
}
