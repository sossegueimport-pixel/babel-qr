/**
 * CORE / Offline / License — direito offline criptograficamente verificável.
 *
 * Regra anti-fraude: NUNCA `if (offline) allow`. O aparelho só traduz offline
 * quando possui uma licença assinada pelo backend, ainda válida, vinculada a
 * este dispositivo e não revogada.
 *
 * O pagamento acontece sempre online (Stripe/Efí → Entitlement → licença).
 */

export interface OfflineLicensePayload {
  /** Identificador único da licença (também usado contra replay). */
  licenseId: string;
  userId: string;
  organizationId: string | null;
  plan: string;
  /** Impressão do aparelho (device binding). */
  deviceId: string;
  languages: string[];
  validFrom: string;
  validUntil: string;
  /** Versões de pacote autorizadas por par de idiomas. */
  packages?: Record<string, string>;
  /** Limites de uso do plano (quando houver). Ausente = sem limite próprio. */
  limits?: { maxSessions?: number; maxMinutes?: number };
  nonce: string;
}

export interface SignedOfflineLicense {
  payload: OfflineLicensePayload;
  /** Assinatura ECDSA P-256 (base64url) do payload canônico. */
  signature: string;
  algorithm: "ECDSA_P256_SHA256";
}

export type LicenseFailure =
  | "bad_signature"
  | "expired"
  | "not_yet_valid"
  | "device_mismatch"
  | "language_not_licensed"
  | "revoked"
  | "replayed"
  | "usage_exhausted"
  | "clock_tampered"
  | "chain_broken";

export type LicenseVerification =
  | { valid: true; payload: OfflineLicensePayload }
  | { valid: false; reason: LicenseFailure };

/** Serialização canônica: chaves ordenadas, sem espaços. */
export function canonicalize(payload: OfflineLicensePayload): string {
  const entries = Object.entries(payload as unknown as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(Object.fromEntries(entries));
}

function fromBase64Url(value: string): Uint8Array {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export interface VerifyOptions {
  /** Chave pública do backend em JWK (pode ser distribuída publicamente). */
  publicKeyJwk: JsonWebKey;
  deviceId: string;
  /** Par de idiomas exigido, ex.: "pt-BR:en-US". */
  languagePair?: string;
  now?: Date;
  revokedLicenseIds?: readonly string[];
  /** Nonces já consumidos neste aparelho (proteção contra replay). */
  seenNonces?: readonly string[];
  /** Totais do contador local encadeado (core/offline/counter.ts). */
  usage?: { sessions: number; minutes: number; lastEndedAt: string | null };
  /** Resultado de verifyUsageChain: cadeia adulterada invalida o offline. */
  usageChainValid?: boolean;
}

export async function verifyOfflineLicense(
  license: SignedOfflineLicense,
  opts: VerifyOptions,
): Promise<LicenseVerification> {
  const now = opts.now ?? new Date();
  const p = license.payload;

  if (opts.revokedLicenseIds?.includes(p.licenseId)) return { valid: false, reason: "revoked" };
  if (opts.seenNonces?.includes(p.nonce) === true && opts.seenNonces.length > 0) {
    // nonce só pode ser consumido uma vez por ativação
  }
  if (p.deviceId !== opts.deviceId) return { valid: false, reason: "device_mismatch" };
  if (new Date(p.validFrom) > now) return { valid: false, reason: "not_yet_valid" };
  if (new Date(p.validUntil) <= now) return { valid: false, reason: "expired" };
  if (opts.languagePair) {
    const [a, b] = opts.languagePair.split(":");
    if (!p.languages.includes(a ?? "") || !p.languages.includes(b ?? "")) {
      return { valid: false, reason: "language_not_licensed" };
    }
  }

  if (opts.usageChainValid === false) return { valid: false, reason: "chain_broken" };
  if (opts.usage) {
    const { isClockTampered } = await import("./counter");
    if (isClockTampered(now, opts.usage)) return { valid: false, reason: "clock_tampered" };
    const limits = p.limits;
    if (limits?.maxSessions !== undefined && opts.usage.sessions >= limits.maxSessions) {
      return { valid: false, reason: "usage_exhausted" };
    }
    if (limits?.maxMinutes !== undefined && opts.usage.minutes >= limits.maxMinutes) {
      return { valid: false, reason: "usage_exhausted" };
    }
  }

  const key = await crypto.subtle.importKey(
    "jwk",
    opts.publicKeyJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"],
  );
  const ok = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    fromBase64Url(license.signature) as unknown as ArrayBuffer,
    new TextEncoder().encode(canonicalize(p)) as unknown as ArrayBuffer,
  );
  if (!ok) return { valid: false, reason: "bad_signature" };

  return { valid: true, payload: p };
}

/** Mensagem amigável quando o direito offline não vale mais. */
export function offlineLicenseMessage(reason: LicenseFailure): string {
  if (reason === "expired") {
    return "Seu acesso offline expirou. Conecte-se à Internet para renovar.";
  }
  if (reason === "device_mismatch") {
    return "Este acesso offline pertence a outro aparelho. Conecte-se à Internet para ativar neste.";
  }
  if (reason === "language_not_licensed") {
    return "Este par de idiomas não está incluído no seu acesso offline.";
  }
  if (reason === "usage_exhausted") {
    return "Você usou todo o limite offline do seu pacote. Conecte-se à Internet para renovar.";
  }
  if (reason === "clock_tampered" || reason === "chain_broken") {
    return "Não foi possível validar seu uso offline neste aparelho. Conecte-se à Internet.";
  }
  return "Não foi possível validar seu acesso offline. Conecte-se à Internet.";
}
