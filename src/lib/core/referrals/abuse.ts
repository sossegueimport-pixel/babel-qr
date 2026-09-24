/**
 * CORE / Antiabuso determinístico de indicação (Etapa 11).
 * Nenhuma heurística isolada bloqueia definitivamente: sinais levam a REVIEW
 * (bônus retido, indicação permanece QUALIFIED para análise). DENY automático
 * só para fatos objetivos (autoindicação), já tratados na atribuição.
 */
import type { DecisionRecord, RewardGate, RiskDecision } from "../decisions/decision";

export const ABUSE_SIGNALS = [
  "shared_device", // mesmo client_hash em sessões do indicador e do convidado
  "referrer_velocity", // muitas indicações do mesmo indicador em 24h
  "fast_qualification", // qualificou poucos minutos após a atribuição
  "high_rejection_ratio", // indicador com muitas indicações rejeitadas
] as const;
export type AbuseSignal = (typeof ABUSE_SIGNALS)[number];

export interface AbuseFacts {
  sharedClientHash: boolean;
  referrerReferralsLast24h: number;
  minutesFromAttributionToQualification: number;
  referrerRejected: number;
  referrerTotal: number;
}

export const ABUSE_LIMITS = {
  maxReferralsPer24h: 10,
  minQualificationMinutes: 5,
  maxRejectionRatio: 0.5,
  minSampleForRatio: 4,
} as const;

export function collectAbuseSignals(f: AbuseFacts): AbuseSignal[] {
  const s: AbuseSignal[] = [];
  if (f.sharedClientHash) s.push("shared_device");
  if (f.referrerReferralsLast24h > ABUSE_LIMITS.maxReferralsPer24h) s.push("referrer_velocity");
  if (f.minutesFromAttributionToQualification < ABUSE_LIMITS.minQualificationMinutes) s.push("fast_qualification");
  if (
    f.referrerTotal >= ABUSE_LIMITS.minSampleForRatio &&
    f.referrerRejected / f.referrerTotal > ABUSE_LIMITS.maxRejectionRatio
  ) s.push("high_rejection_ratio");
  return s;
}

export function riskFromSignals(signals: readonly AbuseSignal[]): RiskDecision {
  if (signals.length === 0) return "LOW";
  if (signals.length === 1 && signals[0] !== "shared_device") return "MEDIUM";
  return "HIGH";
}

/** LOW → GRANT; MEDIUM/HIGH → REVIEW. Nunca DENY por heurística. */
export function gateFromRisk(risk: RiskDecision): RewardGate {
  return risk === "LOW" ? "GRANT" : "REVIEW";
}

export function assessReferralRisk(
  referralId: string,
  facts: AbuseFacts,
  now = new Date(),
): { signals: AbuseSignal[]; record: DecisionRecord<RiskDecision>; gate: RewardGate } {
  const signals = collectAbuseSignals(facts);
  const risk = riskFromSignals(signals);
  return {
    signals,
    gate: gateFromRisk(risk),
    record: {
      decisionType: "REFERRAL_RISK",
      decision: risk,
      confidence: 1,
      reasonCode: signals[0] ?? "no_signal",
      modelVersion: "deterministic-v1",
      inputReference: referralId,
      createdAt: now.toISOString(),
    },
  };
}
