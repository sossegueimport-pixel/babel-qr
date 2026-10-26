import { createHash } from "crypto";

/**
 * CORE / Security — camada única de rate limiting.
 * O escopo é sempre derivado no servidor (hash de IP, userId ou organização),
 * nunca de um valor enviado pelo cliente.
 */

export interface RateLimitRule {
  action: string;
  limit: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  "auth.login": { action: "auth.login", limit: 10, windowMs: 15 * 60_000 },
  "auth.signup": { action: "auth.signup", limit: 5, windowMs: 60 * 60_000 },
  "session.create": { action: "session.create", limit: 20, windowMs: 60 * 60_000 },
  "translation.token": { action: "translation.token", limit: 10, windowMs: 60 * 60_000 },
  "translation.session": { action: "translation.session", limit: 20, windowMs: 60 * 60_000 },
  "support.request": { action: "support.request", limit: 10, windowMs: 60 * 60_000 },
  "qr.create": { action: "qr.create", limit: 30, windowMs: 60 * 60_000 },
  "demo.create": { action: "demo.create", limit: 5, windowMs: 60 * 60_000 },
  "billing.checkout": { action: "billing.checkout", limit: 10, windowMs: 60 * 60_000 },
  "webhook.receive": { action: "webhook.receive", limit: 600, windowMs: 60_000 },
  "admin.write": { action: "admin.write", limit: 60, windowMs: 60_000 },
  "pocket.turn": { action: "pocket.turn", limit: 240, windowMs: 60 * 60_000 },
  "assistant.chat": { action: "assistant.chat", limit: 30, windowMs: 60 * 60_000 },
  "listing.click": { action: "listing.click", limit: 60, windowMs: 60 * 60_000 },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitAction = keyof typeof RATE_LIMITS;
export interface RateLimitResult { allowed: boolean; remaining: number; retryAfterMs: number; }
type Bucket = { hits: number[] };

/** Janela deslizante em memória — por instância. Complementa o limite persistido em banco. */
export class SlidingWindowLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly now: () => number;
  constructor(now: () => number = Date.now) { this.now = now; }
  check(action: RateLimitAction, scope: string): RateLimitResult {
    const rule = RATE_LIMITS[action];
    const key = `${action}:${scope}`;
    const t = this.now();
    const bucket = this.buckets.get(key) ?? { hits: [] };
    bucket.hits = bucket.hits.filter((h) => t - h < rule.windowMs);
    if (bucket.hits.length >= rule.limit) {
      this.buckets.set(key, bucket);
      const oldest = bucket.hits[0] ?? t;
      return { allowed: false, remaining: 0, retryAfterMs: rule.windowMs - (t - oldest) };
    }
    bucket.hits.push(t);
    this.buckets.set(key, bucket);
    return { allowed: true, remaining: rule.limit - bucket.hits.length, retryAfterMs: 0 };
  }
  reset() { this.buckets.clear(); }
}

export const rateLimiter = new SlidingWindowLimiter();

/** Deriva uma chave de limite sem armazenar IP ou token. */
export function hashRateLimitScope(value: string): string {
  return createHash("sha256").update(`touristtalk:rate:${value}`).digest("hex").slice(0, 24);
}
