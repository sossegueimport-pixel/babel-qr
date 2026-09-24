/**
 * CORE / Decisões auxiliares (Etapa 12) — contratos para futura TypeSafe/Jev.
 * Regra: sinal auxiliar NUNCA é fonte de verdade. Só pode tornar a decisão
 * determinística mais cautelosa (GRANT → HOLD/REVIEW), nunca mais permissiva.
 * Proibido para auth, autorização, RLS, saldo, pagamento e crédito direto.
 */
export const RISK_DECISIONS = ["LOW", "MEDIUM", "HIGH"] as const;
export type RiskDecision = (typeof RISK_DECISIONS)[number];

export const REWARD_DECISIONS = ["GRANT", "HOLD", "REVIEW", "DENY"] as const;
export type RewardGate = (typeof REWARD_DECISIONS)[number];

export const DECISION_TYPES = ["REFERRAL_RISK", "REFERRAL_REWARD"] as const;
export type DecisionType = (typeof DECISION_TYPES)[number];

export interface DecisionRecord<D extends string = string> {
  decisionType: DecisionType;
  decision: D;
  confidence: number; // 0..1
  reasonCode: string;
  modelVersion: string; // "deterministic-v1" para regras locais
  inputReference: string; // referência opaca (ex.: referral_id), nunca dado pessoal
  createdAt: string;
}

export function isRiskDecision(v: unknown): v is RiskDecision {
  return (RISK_DECISIONS as readonly unknown[]).includes(v);
}
export function isRewardGate(v: unknown): v is RewardGate {
  return (REWARD_DECISIONS as readonly unknown[]).includes(v);
}

/** Valida uma resposta externa; qualquer coisa fora do contrato é descartada. */
export function parseAuxiliaryRisk(raw: unknown): DecisionRecord<RiskDecision> | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r["decisionType"] !== "REFERRAL_RISK" || !isRiskDecision(r["decision"])) return null;
  const c = r["confidence"];
  if (typeof c !== "number" || !(c >= 0 && c <= 1)) return null;
  if (typeof r["reasonCode"] !== "string" || !/^[a-z0-9_]{1,64}$/.test(r["reasonCode"])) return null;
  if (typeof r["modelVersion"] !== "string" || typeof r["inputReference"] !== "string") return null;
  return {
    decisionType: "REFERRAL_RISK",
    decision: r["decision"] as RiskDecision,
    confidence: c,
    reasonCode: r["reasonCode"] as string,
    modelVersion: (r["modelVersion"] as string).slice(0, 40),
    inputReference: (r["inputReference"] as string).slice(0, 80),
    createdAt: new Date().toISOString(),
  };
}

/** Entrada mínima: referência opaca + sinais/contagens agregadas. Sem PII. */
export interface AuxiliaryRiskInput {
  inputReference: string;
  signals: readonly string[];
  facts?: Readonly<Record<string, number | boolean>>;
}

/** Provedor auxiliar plugável. Recebe só dados estruturados mínimos (LGPD). */
export interface AuxiliaryRiskProvider {
  readonly modelVersion: string;
  /** true = provedor ligado: falha/resposta inválida → REVIEW (fail closed). */
  readonly required?: boolean;
  assess(input: AuxiliaryRiskInput): Promise<unknown>;
}

/** Padrão: nenhum modelo externo. */
export const noAuxiliaryProvider: AuxiliaryRiskProvider = {
  modelVersion: "none",
  assess: async () => null,
};

const GATE_WEIGHT: Record<RewardGate, number> = { GRANT: 0, HOLD: 1, REVIEW: 2, DENY: 3 };

/** Aux só escala: HIGH com confiança ≥ 0.8 → REVIEW; nunca rebaixa nem gera DENY/GRANT. */
export function combineWithAuxiliary(
  deterministic: RewardGate,
  aux: DecisionRecord<RiskDecision> | null,
  opts: { required?: boolean } = {},
): RewardGate {
  // Provedor ligado mas sem resposta válida: nunca assume ALLOW → retém.
  if (!aux) return opts.required && GATE_WEIGHT.REVIEW > GATE_WEIGHT[deterministic] ? "REVIEW" : deterministic;
  const suggested: RewardGate = aux.decision === "HIGH" && aux.confidence >= 0.8 ? "REVIEW" : "GRANT";
  return GATE_WEIGHT[suggested] > GATE_WEIGHT[deterministic] ? suggested : deterministic;
}

/** Metadados de auditoria sem dados sensíveis. */
export function decisionAuditMetadata(d: DecisionRecord) {
  return {
    decision_type: d.decisionType,
    decision: d.decision,
    confidence: d.confidence,
    reason_code: d.reasonCode,
    model_version: d.modelVersion,
    input_reference: d.inputReference,
  };
}
