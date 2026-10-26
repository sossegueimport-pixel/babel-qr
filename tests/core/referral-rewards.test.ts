import { describe, expect, test } from "bun:test";
import { decideReward, eventQualifies, parseReferralRules } from "../../src/lib/core/referrals/rewards";

const rules = parseReferralRules({
  qualifyingEvent: "FIRST_PURCHASE",
  referrerBonusMinutes: 10,
  referredBonusMinutes: 5,
  validityHours: 720,
  maxRewardsPerReferrer: 2,
});

describe("recompensa de indicação", () => {
  test("regras inválidas ou ausentes não concedem nada", () => {
    expect(parseReferralRules(null)).toBeNull();
    expect(parseReferralRules({ qualifyingEvent: "X" })).toBeNull();
    expect(decideReward({ status: "QUALIFIED", rules: null, referrerRewardedCount: 0 }))
      .toEqual({ decision: "HOLD", reason: "no_rules" });
  });
  test("sem qualificação, sem bônus", () => {
    expect(decideReward({ status: "PENDING", rules, referrerRewardedCount: 0 }).decision).toBe("HOLD");
  });
  test("qualificada concede aos dois lados", () => {
    expect(decideReward({ status: "QUALIFIED", rules, referrerRewardedCount: 0 }))
      .toEqual({ decision: "GRANT", referrerMinutes: 10, referredMinutes: 5 });
  });
  test("duplicação e rejeição negadas", () => {
    expect(decideReward({ status: "REWARDED", rules, referrerRewardedCount: 0 }).decision).toBe("DENY");
    expect(decideReward({ status: "REJECTED", rules, referrerRewardedCount: 0 }).decision).toBe("DENY");
  });
  test("limite do indicador preserva o bônus do convidado", () => {
    expect(decideReward({ status: "QUALIFIED", rules, referrerRewardedCount: 2 }))
      .toEqual({ decision: "GRANT", referrerMinutes: 0, referredMinutes: 5 });
  });
  test("eventos qualificantes", () => {
    const f = { paidOrders: 1, paidCents: 500, activeSessions: 0 };
    expect(eventQualifies("FIRST_PURCHASE", f)).toBe(true);
    expect(eventQualifies("PURCHASE_AND_USAGE", f)).toBe(false);
    expect(eventQualifies("MINIMUM_PURCHASE", { ...f, minimumCents: 1000 })).toBe(false);
  });
});

describe("bônus escalonado pela 1ª recarga", () => {
  const q = (m: number | null) => decideReward({ status: "QUALIFIED", rules, referrerRewardedCount: 0, firstPackageMinutes: m });
  test("pacote de 100 min dá 10 min a cada lado", () => {
    expect(q(100)).toEqual({ decision: "GRANT", referrerMinutes: 10, referredMinutes: 10 });
  });
  test("pacote de 300 min dá 20 min a cada lado", () => {
    expect(q(300)).toEqual({ decision: "GRANT", referrerMinutes: 20, referredMinutes: 20 });
  });
  test("pacote de 1000 min dá 20 min", () => {
    expect(q(1000)).toEqual({ decision: "GRANT", referrerMinutes: 20, referredMinutes: 20 });
  });
  test("sem pedido conhecido usa a regra do admin", () => {
    expect(q(null)).toEqual({ decision: "GRANT", referrerMinutes: 10, referredMinutes: 5 });
  });
});
