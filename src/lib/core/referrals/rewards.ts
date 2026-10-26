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

/**
 * Bônus escalonado pelo tamanho da 1ª recarga do convidado (decisão do dono):
 * pacote de 100 min → 10 min; pacotes acima de 100 min → 20 min; abaixo → 0.
 * Mantém o custo do bônus proporcional à receita do pacote.
 */
export const REFERRAL_BONUS_TIERS: readonly { minPackageMinutes: number; bonusMinutes: number }[] = [
  { minPackageMinutes: 101, bonusMinutes: 20 },
  { minPackageMinutes: 100, bonusMinutes: 10 },
];

export function tieredBonusMinutes(firstPackageMinutes: number | null | undefined): number | null {
  if (firstPackageMinutes == null || !Number.isFinite(firstPackageMinutes)) return null;
  const tier = REFERRAL_BONUS_TIERS.find((t) => firstPackageMinutes >= t.minPackageMinutes);
  return tier ? tier.bonusMinutes : 0;
}

export type RewardDecision =
  | { decision: "GRANT"; referrerMinutes: number; referredMinutes: number }
  | { decision: "HOLD"; reason: "no_rules" | "not_qualified" }
  | { decision: "DENY"; reason: "already_rewarded" | "rejected" | "limit_reached" };

export function decideReward(input: {
  status: ReferralStatus;
  rules: ReferralRules | null;
  referrerRewardedCount: number;
  /** Minutos do 1º pacote pago do convidado; quando conhecido, aplica a escada. */
  firstPackageMinutes?: number | null;
}): RewardDecision {
  if (input.status === "REWARDED") return { decision: "DENY", reason: "already_rewarded" };
  if (input.status === "REJECTED") return { decision: "DENY", reason: "rejected" };
  if (input.status !== "QUALIFIED") return { decision: "HOLD", reason: "not_qualified" };
  if (!input.rules) return { decision: "HOLD", reason: "no_rules" };
  const tier = tieredBonusMinutes(input.firstPackageMinutes);
  const referredBonus = tier ?? input.rules.referredBonusMinutes;
  const referrerBonus = tier ?? input.rules.referrerBonusMinutes;
  const referrerMinutes =
    input.referrerRewardedCount >= input.rules.maxRewardsPerReferrer ? 0 : referrerBonus;
  if (referrerMinutes === 0 && referredBonus === 0) {
    return { decision: "DENY", reason: "limit_reached" };
  }
  return { decision: "GRANT", referrerMinutes, referredMinutes: referredBonus };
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
