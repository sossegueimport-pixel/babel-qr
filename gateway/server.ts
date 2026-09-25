/**
 * Efí mTLS Gateway — TouristTalk (Fase 03, somente homologação).
 *
 * NÃO é PaymentService, wallet, ledger, banco nem sistema de usuários.
 * Único papel: autenticar a chamada do backend TouristTalk (HMAC anti-replay),
 * autenticar-se na Efí (OAuth interno, token nunca sai daqui), apresentar o
 * certificado mTLS e devolver resposta sanitizada.
 *
 * Secrets (somente no ambiente do container):
 *   EFI_ENVIRONMENT=homologation   (production é recusado nesta fase)
 *   EFI_CLIENT_ID, EFI_CLIENT_SECRET
 *   EFI_CERTIFICATE_P12_BASE64 (arquivo .p12 da Efí em base64)  ou
 *   EFI_CERTIFICATE_PEM_BASE64 (PEM com certificado + chave privada, em base64)
 *   EFI_CERTIFICATE_PASSPHRASE (opcional)
 *   GATEWAY_HMAC_SECRET            (mesmo valor de EFI_PIX_PROXY_TOKEN no app)
 *   PORT (padrão 8080)
 *
 * Executar: node --experimental-strip-types gateway/server.ts  (Node 22+)
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { request as httpsRequest, Agent } from "node:https";
import {
  GATEWAY_ROUTES,
  GATEWAY_HEADERS,
  parseCreateCharge,
  verifyRequest,
} from "../src/lib/billing/providers/efi-gateway-protocol.ts";

const HOMOLOGATION_HOST = "pix-h.api.efipay.com.br";
const MAX_BODY = 4096;
const RATE_PER_MIN = 60;

// ---------- configuração (lida uma vez; nunca logada) ----------
const env = process.env;
const environment = env["EFI_ENVIRONMENT"] ?? "homologation";
if (environment !== "homologation") {
  console.error("[gateway] recusado: somente EFI_ENVIRONMENT=homologation é permitido nesta fase");
  process.exit(1);
}
const hmacSecret = env["GATEWAY_HMAC_SECRET"] ?? "";
if (hmacSecret.length < 32) {
  console.error("[gateway] GATEWAY_HMAC_SECRET ausente ou curto (mínimo 32)");
  process.exit(1);
}
const clientId = env["EFI_CLIENT_ID"] ?? "";
const clientSecret = env["EFI_CLIENT_SECRET"] ?? "";
const passphrase = env["EFI_CERTIFICATE_PASSPHRASE"] ?? "";

let agent: Agent | null = null;
try {
  const p12 = env["EFI_CERTIFICATE_P12_BASE64"];
  const pem = env["EFI_CERTIFICATE_PEM_BASE64"];
  if (p12) agent = new Agent({ pfx: Buffer.from(p12, "base64"), passphrase, keepAlive: true });
  else if (pem) {
    const buf = Buffer.from(pem, "base64");
    agent = new Agent({ cert: buf, key: buf, passphrase, keepAlive: true });
  }
} catch {
  agent = null; // erro de leitura: nunca registrar o conteúdo
}
// Remove os segredos brutos do ambiente do processo após carregar em memória.
for (const k of ["EFI_CERTIFICATE_P12_BASE64", "EFI_CERTIFICATE_PEM_BASE64", "EFI_CERTIFICATE_PASSPHRASE"])
  delete env[k];

// ---------- estado efêmero em memória (sem banco) ----------
const nonces = new Map<string, number>();
const buckets = new Map<string, { count: number; resetAt: number }>();
let token: { value: string; expiresAt: number } | null = null;

function seen(id: string, expiresAt: number) {
  const now = Date.now();
  if (nonces.size > 10_000) for (const [k, exp] of nonces) if (exp < now) nonces.delete(k);
  if (nonces.has(id)) return true;
  nonces.set(id, expiresAt);
  return false;
}

function rateLimited(ip: string) {
  const now = Date.now();
  const b = buckets.get(ip);
  if (!b || b.resetAt < now) {
    buckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  b.count += 1;
  return b.count > RATE_PER_MIN;
}

function log(correlationId: string, event: string, extra: Record<string, string | number> = {}) {
  // Somente metadados: nunca corpo, cabeçalhos, token, certificado ou chave Pix.
  console.log(JSON.stringify({ at: new Date().toISOString(), correlationId, event, ...extra }));
}

// ---------- Efí (mTLS) ----------
function efiRequest(
  method: string,
  path: string,
  headers: Record<string, string>,
  body = "",
): Promise<{ status: number; json: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    if (!agent) return reject(new Error("certificate_not_loaded"));
    const req = httpsRequest(
      { host: HOMOLOGATION_HOST, path, method, agent, headers, timeout: 15_000 },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          let json: Record<string, unknown> = {};
          try {
            json = data ? (JSON.parse(data) as Record<string, unknown>) : {};
          } catch {
            json = {};
          }
          resolve({ status: res.statusCode ?? 502, json });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("efi_timeout")));
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function accessToken() {
  if (token && token.expiresAt > Date.now() + 30_000) return token.value;
  if (!clientId || !clientSecret) throw new Error("credentials_not_configured");
  const body = JSON.stringify({ grant_type: "client_credentials" });
  const r = await efiRequest(
    "POST",
    "/oauth/token",
    {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(body)),
    },
    body,
  );
  const value = r.json["access_token"];
  if (r.status !== 200 || typeof value !== "string") throw new Error(`efi_oauth_${r.status}`);
  const ttl = typeof r.json["expires_in"] === "number" ? r.json["expires_in"] : 3600;
  token = { value, expiresAt: Date.now() + ttl * 1000 };
  return value;
}

async function efi(method: string, path: string, payload?: unknown) {
  const body = payload === undefined ? "" : JSON.stringify(payload);
  const headers: Record<string, string> = { Authorization: `Bearer ${await accessToken()}` };
  if (body) {
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = String(Buffer.byteLength(body));
  }
  return efiRequest(method, path, headers, body);
}

function sanitizeCharge(j: Record<string, unknown>) {
  const cal = (j["calendario"] ?? {}) as Record<string, unknown>;
  const valor = (j["valor"] ?? {}) as Record<string, unknown>;
  const loc = (j["loc"] ?? {}) as Record<string, unknown>;
  const original = Number(valor["original"]);
  return {
    txid: typeof j["txid"] === "string" ? j["txid"] : "",
    status: typeof j["status"] === "string" ? j["status"] : null,
    amountCents: Number.isFinite(original) ? Math.round(original * 100) : null,
    location: typeof loc["location"] === "string" ? loc["location"] : null,
    createdAt: typeof cal["criacao"] === "string" ? cal["criacao"] : null,
    expiresInSeconds: typeof cal["expiracao"] === "number" ? cal["expiracao"] : null,
    locationId: typeof loc["id"] === "number" ? loc["id"] : null,
  };
}

function sanitizeError(j: Record<string, unknown>) {
  const pick = (k: string) => (typeof j[k] === "string" ? (j[k] as string).slice(0, 200) : undefined);
  return { code: pick("nome") ?? pick("error") ?? "efi_error", message: pick("mensagem") ?? pick("error_description") ?? "" };
}

// ---------- HTTP ----------
function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<string | null> {
  return new Promise((resolve) => {
    let size = 0;
    let data = "";
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) {
        resolve(null);
        req.destroy();
      } else data += c.toString("utf8");
    });
    req.on("end", () => resolve(data));
  });
}

createServer(async (req, res) => {
  const correlationId =
    (req.headers[GATEWAY_HEADERS.correlationId] as string | undefined)?.slice(0, 64) ??
    crypto.randomUUID();
  const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "").split(",")[0]!.trim();
  const method = req.method ?? "GET";
  const path = (req.url ?? "/").split("?")[0]!;
  try {
    // Nunca aceitar chamada de navegador (CORS inexistente + Origin recusado).
    if (req.headers.origin || method === "OPTIONS") return send(res, 403, { error: "forbidden" });
    if (req.url?.includes("?")) return send(res, 400, { error: "query_not_allowed" });
    if (rateLimited(ip)) return send(res, 429, { error: "rate_limited" });

    const body = await readBody(req);
    if (body === null) return send(res, 413, { error: "payload_too_large" });

    const auth = await verifyRequest(hmacSecret, {
      method,
      path,
      body,
      headers: { get: (n) => (req.headers[n] as string | undefined) ?? null },
      seen,
    });
    if (!auth.ok) {
      log(correlationId, "auth_rejected", { reason: auth.reason });
      return send(res, 401, { error: "unauthorized" });
    }

    if (method === "GET" && path === GATEWAY_ROUTES.health.path) {
      return send(res, 200, {
        environment,
        credentialsConfigured: Boolean(clientId && clientSecret),
        certificateLoaded: Boolean(agent),
      });
    }

    if (method === "POST" && path === GATEWAY_ROUTES.createCharge.path) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(body);
      } catch {
        parsed = null;
      }
      const input = parseCreateCharge(parsed);
      if (!input) return send(res, 400, { error: "invalid_payload" });
      const r = await efi("PUT", `/v2/cob/${input.txid}`, {
        calendario: { expiracao: 1800 },
        valor: { original: (input.amountCents / 100).toFixed(2) },
        chave: input.pixKey,
      });
      log(correlationId, "create_charge", { status: r.status });
      if (r.status !== 201 && r.status !== 200) return send(res, 502, sanitizeError(r.json));
      const { locationId: _l, ...charge } = sanitizeCharge(r.json);
      return send(res, 201, charge);
    }

    if (method === "GET") {
      const qr = GATEWAY_ROUTES.getQrCode.pattern.exec(path);
      if (qr) {
        const c = await efi("GET", `/v2/cob/${qr[1]}`);
        if (c.status !== 200) return send(res, c.status === 404 ? 404 : 502, sanitizeError(c.json));
        const locId = sanitizeCharge(c.json).locationId;
        if (locId === null) return send(res, 502, { code: "location_missing", message: "" });
        const q = await efi("GET", `/v2/loc/${locId}/qrcode`);
        log(correlationId, "get_qrcode", { status: q.status });
        if (q.status !== 200 || typeof q.json["qrcode"] !== "string")
          return send(res, 502, sanitizeError(q.json));
        return send(res, 200, {
          qrcode: q.json["qrcode"],
          imagemQrcode: typeof q.json["imagemQrcode"] === "string" ? q.json["imagemQrcode"] : null,
        });
      }
      const ch = GATEWAY_ROUTES.getCharge.pattern.exec(path);
      if (ch) {
        const c = await efi("GET", `/v2/cob/${ch[1]}`);
        log(correlationId, "get_charge", { status: c.status });
        if (c.status !== 200) return send(res, c.status === 404 ? 404 : 502, sanitizeError(c.json));
        const { locationId: _l, ...charge } = sanitizeCharge(c.json);
        return send(res, 200, charge);
      }
    }
    return send(res, 404, { error: "not_found" });
  } catch (e) {
    const reason = e instanceof Error ? e.message.replace(/[^a-z0-9_]/gi, "").slice(0, 60) : "error";
    log(correlationId, "failure", { reason });
    return send(res, 502, { code: reason || "gateway_error", message: "" });
  }
}).listen(Number(env["PORT"] ?? 8080), () => log("boot", "listening", { environment }));
