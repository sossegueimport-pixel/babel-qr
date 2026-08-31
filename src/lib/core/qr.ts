/**
 * CORE / Access — QRCodeService único.
 * Não existe HotelQRCode, RestaurantQRCode nem TouristQRCode: existe UM
 * QR com tipo, dono, contexto, expiração e permissões.
 */

export type QrType =
  | "merchant" // permanente do estabelecimento
  | "tourist" // temporário do turista
  | "station" // posto/atendente
  | "location" // mesa, balcão, quarto, área
  | "vehicle" // ônibus, táxi, transfer
  | "event"; // evento específico

export interface QrDescriptor {
  type: QrType;
  /** Identificador aleatório opaco — nunca dado pessoal. */
  code: string;
  organizationId: string | null;
  /** Segmento/uso: hotel, restaurante, aeroporto, taxi… (configuração, não código novo). */
  context?: string | null;
  expiresAt?: string | null;
  /** Quantidade máxima de sessões que este QR pode originar (anti-replay). */
  maxUses?: number | null;
  uses?: number;
  active?: boolean;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I

/** Identificador opaco, aleatório e sem informação embutida. */
export function generateQrCode(length = 10): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

const SENSITIVE_PATTERNS: RegExp[] = [
  /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/, // CPF
  /[\w.+-]+@[\w-]+\.[\w.]+/, // e-mail
  /\b\+?\d{2}\s?\(?\d{2}\)?\s?\d{4,5}-?\d{4}\b/, // telefone
  /\b(sk_live|sk_test|whsec_|eyJ[\w-]{10,})/, // chaves/tokens
  /\b(password|senha|api[_-]?key|secret)\b/i,
];

/** Nenhum QR pode carregar dado sensível — só identificador opaco. */
export function assertQrPayloadIsSafe(payload: string): void {
  for (const re of SENSITIVE_PATTERNS) {
    if (re.test(payload)) throw new Error("QR payload rejeitado: contém dado sensível.");
  }
}

export type QrResolution =
  | { ok: true; descriptor: QrDescriptor }
  | { ok: false; reason: "not_found" | "inactive" | "expired" | "exhausted" };

/** Validação única de expiração/estado/replay para qualquer tipo de QR. */
export function resolveQr(
  descriptor: QrDescriptor | null | undefined,
  now: Date = new Date(),
): QrResolution {
  if (!descriptor) return { ok: false, reason: "not_found" };
  if (descriptor.active === false) return { ok: false, reason: "inactive" };
  if (descriptor.expiresAt && new Date(descriptor.expiresAt).getTime() <= now.getTime()) {
    return { ok: false, reason: "expired" };
  }
  if (
    typeof descriptor.maxUses === "number" &&
    descriptor.maxUses > 0 &&
    (descriptor.uses ?? 0) >= descriptor.maxUses
  ) {
    return { ok: false, reason: "exhausted" };
  }
  return { ok: true, descriptor };
}

/** QR permanente jamais concede privilégio administrativo. */
export function grantsAdministrativeAccess(type: QrType): boolean {
  void type;
  return false;
}

/**
 * Texto personalizado do QR (nome do ponto, mensagem ao turista).
 * Nunca aceitamos HTML arbitrário nem dado sensível.
 */
export function sanitizeQrText(input: unknown, maxLength = 120): string {
  const raw = typeof input === "string" ? input : "";
  const clean = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/[<>]/g, " ")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
  assertQrPayloadIsSafe(clean);
  return clean;
}

/** Comprimento mínimo de token público não enumerável. */
export const PUBLIC_TOKEN_LENGTH = 14;

/** Token público do ponto de atendimento — opaco, aleatório e revogável. */
export function generatePublicToken(): string {
  return generateQrCode(PUBLIC_TOKEN_LENGTH);
}
