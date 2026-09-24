import { describe, expect, test } from "bun:test";
import { assessReferralRisk, collectAbuseSignals, riskFromSignals } from "../../src/lib/core/referrals/abuse";
import {
  combineWithAuxiliary,
  decisionAuditMetadata,
  parseAuxiliaryRisk,
} from "../../src/lib/core/decisions/decision";
import { canTransitionReferral } from "../../src/lib/core/referrals/referrals";
import { grantsEntitlement } from "../../src/lib/billing/payment-status";

const clean = {
  sharedClientHash: false,
  referrerReferralsLast24h: 1,
  minutesFromAttributionToQualification: 600,
  referrerRejected: 0,
  referrerTotal: 1,
};

describe("antiabuso determinístico (etapa 11)", () => {
  test("indicação limpa concede", () => {
    const r = assessReferralRisk("ref-1", clean);
    expect(r.signals).toEqual([]);
    expect(r.record.decision).toBe("LOW");
    expect(r.gate).toBe("GRANT");
  });
  test("mesmo aparelho retém para análise, sem negar", () => {
    const r = assessReferralRisk("ref-2", { ...clean, sharedClientHash: true });
    expect(r.record.decision).toBe("HIGH");
    expect(r.gate).toBe("REVIEW");
  });
  test("heurística isolada leve fica em MEDIUM → REVIEW, nunca DENY", () => {
    const s = collectAbuseSignals({ ...clean, referrerReferralsLast24h: 50 });
    expect(s).toEqual(["referrer_velocity"]);
    expect(riskFromSignals(s)).toBe("MEDIUM");
    expect(assessReferralRisk("r", { ...clean, referrerReferralsLast24h: 50 }).gate).toBe("REVIEW");
  });
  test("qualificação instantânea e taxa de rejeição alta são sinais", () => {
    const s = collectAbuseSignals({
      ...clean, minutesFromAttributionToQualification: 1, referrerRejected: 4, referrerTotal: 5,
    });
    expect(s).toContain("fast_qualification");
    expect(s).toContain("high_rejection_ratio");
    expect(riskFromSignals(s)).toBe("HIGH");
  });
  test("amostra pequena não dispara taxa de rejeição", () => {
    expect(collectAbuseSignals({ ...clean, referrerRejected: 2, referrerTotal: 2 })).toEqual([]);
  });
});

describe("contratos de decisão auxiliar (etapa 12)", () => {
  const ok = { decisionType: "REFERRAL_RISK", decision: "HIGH", confidence: 0.9, reasonCode: "pattern", modelVersion: "jev-0", inputReference: "ref" };
  test("resposta fora do contrato é descartada", () => {
    expect(parseAuxiliaryRisk(null)).toBeNull();
    expect(parseAuxiliaryRisk({ ...ok, decision: "PAID" })).toBeNull();
    expect(parseAuxiliaryRisk({ ...ok, confidence: 2 })).toBeNull();
    expect(parseAuxiliaryRisk({ ...ok, reasonCode: "Parece pago!" })).toBeNull();
    expect(parseAuxiliaryRisk(ok)?.decision).toBe("HIGH");
  });
  test("sinal auxiliar só escala, nunca libera", () => {
    const high = parseAuxiliaryRisk(ok);
    const low = parseAuxiliaryRisk({ ...ok, decision: "LOW" });
    expect(combineWithAuxiliary("GRANT", high)).toBe("REVIEW");
    expect(combineWithAuxiliary("REVIEW", low)).toBe("REVIEW");
    expect(combineWithAuxiliary("DENY", low)).toBe("DENY");
    expect(combineWithAuxiliary("HOLD", low)).toBe("HOLD");
    expect(combineWithAuxiliary("GRANT", parseAuxiliaryRisk({ ...ok, confidence: 0.5 }))).toBe("GRANT");
    expect(combineWithAuxiliary("GRANT", null)).toBe("GRANT");
  });
  test("auditoria não carrega dados pessoais", () => {
    const meta = decisionAuditMetadata(assessReferralRisk("ref-9", clean).record);
    expect(Object.keys(meta).sort()).toEqual(
      ["confidence", "decision", "decision_type", "input_reference", "model_version", "reason_code"],
    );
  });
});

describe("invariantes TypeSafe (etapa 13)", () => {
  test("somente PAID gera crédito", () => {
    expect(grantsEntitlement("PAID")).toBe(true);
    for (const s of ["CREATED", "PENDING_PAYMENT", "PIX_AVAILABLE", "FAILED", "EXPIRED", "CANCELED", "REFUNDED"] as const) {
      expect(grantsEntitlement(s)).toBe(false);
    }
  });
  test("indicação não pula qualificação nem volta atrás", () => {
    expect(canTransitionReferral("PENDING", "REWARDED")).toBe(false);
    expect(canTransitionReferral("REWARDED", "QUALIFIED")).toBe(false);
    expect(canTransitionReferral("PENDING", "QUALIFIED")).toBe(true);
  });
});
