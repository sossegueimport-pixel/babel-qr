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
