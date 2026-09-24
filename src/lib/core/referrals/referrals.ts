/**
 * CORE / Referral — contratos tipados (Etapa 9). Sem bônus aqui: a recompensa
 * (Etapa 10) só acontece após qualificação e passa pelo ledger/CreditWallet.
 */
export const REFERRAL_STATUSES = ["PENDING", "QUALIFIED", "REWARDED", "REJECTED"] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export const QUALIFYING_EVENTS = [
  "FIRST_PURCHASE",
  "FIRST_CONVERSATION",
  "PURCHASE_AND_USAGE",
  "MINIMUM_PURCHASE",
] as const;
export type QualifyingEvent = (typeof QUALIFYING_EVENTS)[number];

const TRANSITIONS: Record<ReferralStatus, readonly ReferralStatus[]> = {
  PENDING: ["QUALIFIED", "REJECTED"],
  QUALIFIED: ["REWARDED", "REJECTED"],
  REWARDED: [],
  REJECTED: [],
};

export function canTransitionReferral(from: ReferralStatus, to: ReferralStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Alfabeto sem caracteres ambíguos (0/O, 1/I). Não deriva de IDs internos. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const REFERRAL_CODE_RE = /^[A-Z2-9]{6,12}$/;

export function generateReferralCode(length = 8, rand: (n: number) => Uint8Array = randomBytes): string {
  const bytes = rand(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i]! % ALPHABET.length];
  return out;
}

function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

export function normalizeReferralCode(raw: unknown): string | null {
  const code = String(raw ?? "").trim().toUpperCase();
  return REFERRAL_CODE_RE.test(code) ? code : null;
}

export type AttributionDecision =
  | { ok: true }
  | { ok: false; reason: "invalid_code" | "self_referral" | "already_referred" | "account_too_old" };

/** Atribuição só vale para contas novas (janela padrão de 7 dias). */
export function decideAttribution(input: {
  referrerUserId: string | null;
  referredUserId: string;
  alreadyReferred: boolean;
  referredCreatedAt: Date;
  now?: Date;
  maxAccountAgeDays?: number;
}): AttributionDecision {
  if (!input.referrerUserId) return { ok: false, reason: "invalid_code" };
  if (input.referrerUserId === input.referredUserId) return { ok: false, reason: "self_referral" };
  if (input.alreadyReferred) return { ok: false, reason: "already_referred" };
  const ageMs = (input.now ?? new Date()).getTime() - input.referredCreatedAt.getTime();
  if (ageMs > (input.maxAccountAgeDays ?? 7) * 86_400_000) return { ok: false, reason: "account_too_old" };
  return { ok: true };
}
