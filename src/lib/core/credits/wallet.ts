/**
 * CORE / Credits — carteira de minutos.
 *
 * Pacote não é "plano com nome bonito": é uma quantidade de minutos com
 * validade. Toda a matemática vive aqui (pura e testável); a persistência e
 * o débito ficam em credits.server.ts, sempre no servidor.
 */
export interface CreditGrant {
  id: string;
  minutes: number;
  secondsUsed: number;
  validFrom: string;
  validUntil: string;
  offlineAllowed: boolean;
  source: string;
}

export interface WalletState {
  /** Segundos comprados e ainda dentro da validade. */
  totalSeconds: number;
  usedSeconds: number;
  remainingSeconds: number;
  remainingMinutes: number;
  /** Percentual restante (0–100), útil para a barra do dashboard. */
  percentRemaining: number;
  /** Fim da validade mais distante entre os créditos vigentes. */
  validUntil: string | null;
  offlineAllowed: boolean;
  /** Tem saldo e validade — pode abrir sessão de tradução. */
  active: boolean;
}

export const EMPTY_WALLET: WalletState = {
  totalSeconds: 0,
  usedSeconds: 0,
  remainingSeconds: 0,
  remainingMinutes: 0,
  percentRemaining: 0,
  validUntil: null,
  offlineAllowed: false,
  active: false,
};

function isValid(grant: CreditGrant, now: Date) {
  const from = new Date(grant.validFrom).getTime();
  const until = new Date(grant.validUntil).getTime();
  return from <= now.getTime() && until > now.getTime();
}

export function activeGrants(grants: readonly CreditGrant[], now: Date = new Date()): CreditGrant[] {
  return grants.filter((g) => isValid(g, now) && g.minutes * 60 - g.secondsUsed > 0);
}

export function summarizeWallet(
  grants: readonly CreditGrant[],
  now: Date = new Date(),
): WalletState {
  const valid = grants.filter((g) => isValid(g, now));
  if (valid.length === 0) return EMPTY_WALLET;

  const totalSeconds = valid.reduce((a, g) => a + g.minutes * 60, 0);
  const usedSeconds = valid.reduce((a, g) => a + Math.min(g.secondsUsed, g.minutes * 60), 0);
  const remainingSeconds = Math.max(totalSeconds - usedSeconds, 0);
  const validUntil = valid
    .map((g) => g.validUntil)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0]!;

  return {
    totalSeconds,
    usedSeconds,
    remainingSeconds,
    remainingMinutes: Math.floor(remainingSeconds / 60),
    percentRemaining: totalSeconds === 0 ? 0 : Math.round((remainingSeconds / totalSeconds) * 100),
    validUntil,
    offlineAllowed: valid.some((g) => g.offlineAllowed && g.minutes * 60 - g.secondsUsed > 0),
    active: remainingSeconds > 0,
  };
}

/** Ordem de consumo: expira antes primeiro, para não desperdiçar crédito. */
export function debitPlan(
  grants: readonly CreditGrant[],
  seconds: number,
  now: Date = new Date(),
): Array<{ grantId: string; seconds: number }> {
  if (seconds <= 0) return [];
  const ordered = activeGrants(grants, now).sort(
    (a, b) => new Date(a.validUntil).getTime() - new Date(b.validUntil).getTime(),
  );
  const plan: Array<{ grantId: string; seconds: number }> = [];
  let left = Math.floor(seconds);
  for (const grant of ordered) {
    if (left <= 0) break;
    const free = grant.minutes * 60 - grant.secondsUsed;
    const take = Math.min(free, left);
    if (take > 0) {
      plan.push({ grantId: grant.id, seconds: take });
      left -= take;
    }
  }
  return plan;
}
