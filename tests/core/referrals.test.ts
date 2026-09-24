import { describe, expect, test } from "bun:test";
import {
  canTransitionReferral,
  decideAttribution,
  generateReferralCode,
  normalizeReferralCode,
  REFERRAL_CODE_RE,
} from "../../src/lib/core/referrals/referrals";

const now = new Date("2026-09-24T00:00:00Z");
const base = { referredUserId: "b", alreadyReferred: false, referredCreatedAt: now, now };

describe("indicação — contratos", () => {
  test("código válido e sem caracteres ambíguos", () => {
    for (let i = 0; i < 50; i++) expect(REFERRAL_CODE_RE.test(generateReferralCode())).toBe(true);
    expect(normalizeReferralCode(" abc234 ")).toBe("ABC234");
    expect(normalizeReferralCode("../x")).toBeNull();
  });
  test("atribuição válida", () => {
    expect(decideAttribution({ ...base, referrerUserId: "a" })).toEqual({ ok: true });
  });
  test("rejeições", () => {
    expect(decideAttribution({ ...base, referrerUserId: null })).toEqual({ ok: false, reason: "invalid_code" });
    expect(decideAttribution({ ...base, referrerUserId: "b" })).toEqual({ ok: false, reason: "self_referral" });
    expect(decideAttribution({ ...base, referrerUserId: "a", alreadyReferred: true }))
      .toEqual({ ok: false, reason: "already_referred" });
    expect(decideAttribution({ ...base, referrerUserId: "a", referredCreatedAt: new Date("2026-09-01") }))
      .toEqual({ ok: false, reason: "account_too_old" });
  });
  test("bônus nunca sem qualificação", () => {
    expect(canTransitionReferral("PENDING", "REWARDED")).toBe(false);
    expect(canTransitionReferral("PENDING", "QUALIFIED")).toBe(true);
    expect(canTransitionReferral("QUALIFIED", "REWARDED")).toBe(true);
    expect(canTransitionReferral("REWARDED", "REWARDED")).toBe(false);
  });
});
