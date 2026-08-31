/**
 * CORE / Entitlements — separa PAGAMENTO de PERMISSÃO DE USO.
 * "pagamento confirmado" gera um entitlement; é o entitlement (e não o
 * pagamento) que autoriza abrir uma sessão de tradução.
 */

export type EntitlementKind = "trial" | "pass" | "subscription";

export interface Entitlement {
  kind: EntitlementKind;
  organizationId: string | null;
  planCode: string | null;
  startsAt: string;
  /** Null = sem data final (assinatura recorrente ativa). */
  endsAt: string | null;
  limits: {
    monthlyMinutes: number;
    dailyMinutes: number;
    maxSessionMinutes: number;
    maxConcurrentSessions: number;
  };
}

export interface UsageSnapshot {
  monthMinutes: number;
  dayMinutes: number;
  activeSessions: number;
}

export type EntitlementDecision =
  | { allowed: true; maxSessionMinutes: number }
  | {
      allowed: false;
      reason: "expired" | "monthly_quota" | "daily_quota" | "concurrency";
    };

export function isActive(entitlement: Entitlement, now: Date = new Date()): boolean {
  if (new Date(entitlement.startsAt).getTime() > now.getTime()) return false;
  if (!entitlement.endsAt) return true;
  return new Date(entitlement.endsAt).getTime() > now.getTime();
}

/** Decisão única de "pode abrir sessão?" — usada por QR, link, atendimento e demo. */
export function canStartSession(
  entitlement: Entitlement,
  usage: UsageSnapshot,
  now: Date = new Date(),
): EntitlementDecision {
  if (!isActive(entitlement, now)) return { allowed: false, reason: "expired" };
  const l = entitlement.limits;
  if (usage.monthMinutes >= l.monthlyMinutes) return { allowed: false, reason: "monthly_quota" };
  if (usage.dayMinutes >= l.dailyMinutes) return { allowed: false, reason: "daily_quota" };
  if (usage.activeSessions >= l.maxConcurrentSessions) {
    return { allowed: false, reason: "concurrency" };
  }
  return { allowed: true, maxSessionMinutes: l.maxSessionMinutes };
}

export const TRIAL_ENTITLEMENT_LIMITS: Entitlement["limits"] = {
  monthlyMinutes: 60,
  dailyMinutes: 20,
  maxSessionMinutes: 10,
  maxConcurrentSessions: 1,
};

export function trialEntitlement(organizationId: string | null, now: Date = new Date()): Entitlement {
  return {
    kind: "trial",
    organizationId,
    planCode: null,
    startsAt: new Date(now.getTime() - 1000).toISOString(),
    endsAt: null,
    limits: TRIAL_ENTITLEMENT_LIMITS,
  };
}
