/**
 * CORE / Trial — política determinística dos minutos gratuitos.
 *
 * TRAVA 1: o sinal auxiliar (Jev) NUNCA decide sozinho. A negação de um novo
 * trial só acontece por sinais objetivos configurados; o risco pode, no
 * máximo, endurecer uma decisão que já tem ao menos um sinal objetivo, ou
 * marcar o caso para revisão manual.
 *
 * Saldo comprado (PURCHASE) é absolutamente independente desta decisão:
 * nada aqui remove, bloqueia ou altera minutos pagos.
 */
import type { DecisionRecord, RiskDecision } from "../decisions/decision";

export interface TrialPolicyConfig {
  /** Minutos gratuitos concedidos por trial. */
  freeMinutes: number;
  maxTrialsPerAccount: number;
  maxTrialsPerDevice: number;
  maxTrialsPerIp24h: number;
  /** Intervalo mínimo entre dois trials da mesma conta/aparelho. */
  cooldownDays: number;
  requireVerifiedEmail: boolean;
}

export const DEFAULT_TRIAL_POLICY: TrialPolicyConfig = {
  freeMinutes: 2,
  maxTrialsPerAccount: 1,
  maxTrialsPerDevice: 1,
  maxTrialsPerIp24h: 5,
  cooldownDays: 0,
  requireVerifiedEmail: false,
};

export interface TrialFacts {
  trialsForAccount: number;
  trialsForDevice: number;
  trialsForIp24h: number;
  /** Dias desde o último trial da conta; null = nunca teve. */
  daysSinceLastTrial: number | null;
  emailVerified: boolean;
}

export const TRIAL_OBJECTIVE_SIGNALS = [
  "account_limit_reached",
  "device_limit_reached",
  "ip_limit_reached",
  "cooldown_active",
  "email_not_verified",
] as const;
export type TrialObjectiveSignal = (typeof TRIAL_OBJECTIVE_SIGNALS)[number];

export type TrialOutcome = "GRANT" | "REVIEW" | "DENY";

export interface TrialDecision {
  outcome: TrialOutcome;
  minutes: number;
  /** Código auditável do motivo. */
  reasonCode: string;
  objectiveSignals: TrialObjectiveSignal[];
  riskSignal: RiskDecision | null;
  /** Invariante: a decisão jamais toca saldo comprado. */
  affectsPurchasedBalance: false;
}

export function collectTrialSignals(
  facts: TrialFacts,
  config: TrialPolicyConfig = DEFAULT_TRIAL_POLICY,
): TrialObjectiveSignal[] {
  const s: TrialObjectiveSignal[] = [];
  if (facts.trialsForAccount >= config.maxTrialsPerAccount) s.push("account_limit_reached");
  if (facts.trialsForDevice >= config.maxTrialsPerDevice) s.push("device_limit_reached");
  if (facts.trialsForIp24h >= config.maxTrialsPerIp24h) s.push("ip_limit_reached");
  if (
    config.cooldownDays > 0 &&
    facts.daysSinceLastTrial != null &&
    facts.daysSinceLastTrial < config.cooldownDays
  ) {
    s.push("cooldown_active");
  }
  if (config.requireVerifiedEmail && !facts.emailVerified) s.push("email_not_verified");
  return s;
}

/**
 * Decisão única de "concede novo trial gratuito?".
 * - Sem sinal objetivo: concede (risco alto só marca REVIEW).
 * - Com sinal objetivo: nega.
 * O parâmetro `risk` é apenas um sinal; nunca é autoridade.
 */
export function decideTrialGrant(
  facts: TrialFacts,
  config: TrialPolicyConfig = DEFAULT_TRIAL_POLICY,
  risk: DecisionRecord<RiskDecision> | null = null,
): TrialDecision {
  const objectiveSignals = collectTrialSignals(facts, config);
  const riskSignal = risk?.decision ?? null;
  const highRisk = risk != null && risk.decision === "HIGH" && risk.confidence >= 0.8;

  if (objectiveSignals.length > 0) {
    return {
      outcome: "DENY",
      minutes: 0,
      reasonCode: objectiveSignals[0] as string,
      objectiveSignals,
      riskSignal,
      affectsPurchasedBalance: false,
    };
  }

  if (highRisk) {
    return {
      outcome: "REVIEW",
      minutes: 0,
      reasonCode: "risk_signal_review",
      objectiveSignals,
      riskSignal,
      affectsPurchasedBalance: false,
    };
  }

  return {
    outcome: "GRANT",
    minutes: Math.max(0, Math.floor(config.freeMinutes)),
    reasonCode: "eligible",
    objectiveSignals,
    riskSignal,
    affectsPurchasedBalance: false,
  };
}

/** Normaliza a política guardada em admin_settings, sem confiar no formato. */
export function resolveTrialPolicy(stored: unknown): TrialPolicyConfig {
  const raw = (stored ?? {}) as Record<string, unknown>;
  const d = DEFAULT_TRIAL_POLICY;
  const int = (v: unknown, fallback: number, max: number) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 0 && n <= max ? n : fallback;
  };
  return {
    freeMinutes: int(raw["free_minutes"], d.freeMinutes, 120),
    maxTrialsPerAccount: int(raw["max_trials_per_account"], d.maxTrialsPerAccount, 100),
    maxTrialsPerDevice: int(raw["max_trials_per_device"], d.maxTrialsPerDevice, 100),
    maxTrialsPerIp24h: int(raw["max_trials_per_ip_24h"], d.maxTrialsPerIp24h, 1000),
    cooldownDays: int(raw["cooldown_days"], d.cooldownDays, 365),
    requireVerifiedEmail:
      typeof raw["require_verified_email"] === "boolean"
        ? (raw["require_verified_email"] as boolean)
        : d.requireVerifiedEmail,
  };
}

export function trialPolicyToJson(c: TrialPolicyConfig): Record<string, unknown> {
  return {
    free_minutes: c.freeMinutes,
    max_trials_per_account: c.maxTrialsPerAccount,
    max_trials_per_device: c.maxTrialsPerDevice,
    max_trials_per_ip_24h: c.maxTrialsPerIp24h,
    cooldown_days: c.cooldownDays,
    require_verified_email: c.requireVerifiedEmail,
  };
}
