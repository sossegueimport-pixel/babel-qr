/**
 * CORE / Offline / Coverage — dias de cobertura offline de emergência.
 * Regra única: pacote pago concede 7 dias (até 100 min) ou 15 dias (acima);
 * indicação qualificada concede +10 dias a quem indicou e +3 ao convidado.
 * O saldo restante nunca passa de 45 dias. Nunca toca minutos online.
 */
export const OFFLINE_MAX_DAYS = 45;
export const REFERRER_OFFLINE_DAYS = 10;
export const REFERRED_OFFLINE_DAYS = 3;
const DAY = 86_400_000;

export type CoverageSource = "package" | "referral" | "referral_welcome";

export function packageOfflineDays(minutes: number): number {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  return minutes > 100 ? 15 : 7;
}

export interface CoverageGrant { days: number; createdAt: string }

/** Concessões em ordem; cada uma estende o fim, limitado a 45 dias à frente. */
export function computeCoverageEnd(grants: readonly CoverageGrant[]): Date | null {
  let end: number | null = null;
  const sorted = [...grants].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const g of sorted) {
    const at = new Date(g.createdAt).getTime();
    if (!Number.isFinite(at) || g.days <= 0) continue;
    const base = end && end > at ? end : at;
    end = Math.min(base + g.days * DAY, at + OFFLINE_MAX_DAYS * DAY);
  }
  return end === null ? null : new Date(end);
}

export function remainingCoverageDays(end: Date | null, now: Date = new Date()): number {
  if (!end) return 0;
  const ms = end.getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / DAY);
}

/**
 * Diárias de uso (regra vigente). Concessões valem 12 meses a partir da
 * compra/indicação; saldo = soma das concessões válidas (teto 45) menos os
 * dias em que o usuário INICIOU uma conversa offline. Queda de sinal sem
 * conversa não desconta nada; várias conversas no mesmo dia = 1 diária.
 */
export const OFFLINE_GRANT_VALIDITY_DAYS = 365;

export interface UsageDaysBalance {
  totalDays: number;
  usedDays: number;
  availableDays: number;
  usedToday: boolean;
  /** Validade da concessão mais recente (12 meses). */
  expiresAt: string | null;
}

export function todayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function computeUsageDays(
  grants: readonly CoverageGrant[],
  usedDates: readonly string[],
  now: Date = new Date(),
): UsageDaysBalance {
  const cutoff = now.getTime() - OFFLINE_GRANT_VALIDITY_DAYS * DAY;
  const valid = grants.filter((g) => {
    const at = new Date(g.createdAt).getTime();
    return Number.isFinite(at) && at > cutoff && g.days > 0;
  });
  const totalDays = Math.min(OFFLINE_MAX_DAYS, valid.reduce((s, g) => s + g.days, 0));
  const first = valid.map((g) => g.createdAt.slice(0, 10)).sort()[0];
  const days = new Set(usedDates.filter((u) => first && u >= first));
  const usedDays = days.size;
  const last = valid.map((g) => new Date(g.createdAt).getTime()).sort((a, b) => b - a)[0];
  return {
    totalDays,
    usedDays,
    availableDays: Math.max(0, totalDays - usedDays),
    usedToday: days.has(todayKey(now)),
    expiresAt: last ? new Date(last + OFFLINE_GRANT_VALIDITY_DAYS * DAY).toISOString() : null,
  };
}
