/**
 * CORE / Referral Reward — decisão determinística (Etapa 10).
 * Referral → Qualification → Reward → CreditTransaction → CreditWallet.
 * Valores vêm do administrador (admin_settings.referral_rules); sem regra
 * configurada, nada é concedido.
 */
import { QUALIFYING_EVENTS, type QualifyingEvent, type ReferralStatus } from "./referrals";

export interface ReferralRules {
  qualifyingEvent: QualifyingEvent;
  referrerBonusMinutes: number;
  referredBonusMinutes: number;
  validityHours: number;
  maxRewardsPerReferrer: number;
}

export function parseReferralRules(raw: unknown): ReferralRules | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const int = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : null);
  const ev = r["qualifyingEvent"];
  const rules = {
    qualifyingEvent: (QUALIFYING_EVENTS as readonly unknown[]).includes(ev) ? (ev as QualifyingEvent) : null,
    referrerBonusMinutes: int(r["referrerBonusMinutes"]),
    referredBonusMinutes: int(r["referredBonusMinutes"]),
    validityHours: int(r["validityHours"]),
    maxRewardsPerReferrer: int(r["maxRewardsPerReferrer"]),
  };
  if (Object.values(rules).some((v) => v === null) || rules.validityHours === 0) return null;
  return rules as ReferralRules;
}

export type RewardDecision =
  | { decision: "GRANT"; referrerMinutes: number; referredMinutes: number }
  | { decision: "HOLD"; reason: "no_rules" | "not_qualified" }
  | { decision: "DENY"; reason: "already_rewarded" | "rejected" | "limit_reached" };

export function decideReward(input: {
  status: ReferralStatus;
  rules: ReferralRules | null;
  referrerRewardedCount: number;
}): RewardDecision {
  if (input.status === "REWARDED") return { decision: "DENY", reason: "already_rewarded" };
  if (input.status === "REJECTED") return { decision: "DENY", reason: "rejected" };
  if (input.status !== "QUALIFIED") return { decision: "HOLD", reason: "not_qualified" };
  if (!input.rules) return { decision: "HOLD", reason: "no_rules" };
  const referrerMinutes =
    input.referrerRewardedCount >= input.rules.maxRewardsPerReferrer ? 0 : input.rules.referrerBonusMinutes;
  if (referrerMinutes === 0 && input.rules.referredBonusMinutes === 0) {
    return { decision: "DENY", reason: "limit_reached" };
  }
  return { decision: "GRANT", referrerMinutes, referredMinutes: input.rules.referredBonusMinutes };
}

/** O evento ocorrido satisfaz a regra configurada? */
export function eventQualifies(
  rule: QualifyingEvent,
  facts: { paidOrders: number; paidCents: number; activeSessions: number; minimumCents?: number },
): boolean {
  switch (rule) {
    case "FIRST_PURCHASE": return facts.paidOrders >= 1;
    case "FIRST_CONVERSATION": return facts.activeSessions >= 1;
    case "PURCHASE_AND_USAGE": return facts.paidOrders >= 1 && facts.activeSessions >= 1;
    case "MINIMUM_PURCHASE": return facts.paidCents >= (facts.minimumCents ?? Infinity);
  }
}
