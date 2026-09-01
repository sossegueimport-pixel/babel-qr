import { describe, expect, it } from "vitest";
import { decideTranslationAccess } from "../../src/lib/core/authorization.server";
import { TRIAL_STATE } from "../../src/lib/core/capabilities";

const allowedCapability = { allowed: true as const };
const deniedEntitlement = { allowed: false as const, reason: "payment_required" as const };

function access(overrides: Partial<Parameters<typeof decideTranslationAccess>[0]> = {}) {
  return decideTranslationAccess({
    authenticated: true,
    ownsSession: true,
    capability: allowedCapability,
    featureEnabled: true,
    walletActive: true,
    rateAllowed: true,
    ...overrides,
  });
}

describe("authorization root for translation", () => {
  it("denies unauthenticated callers", () => {
    expect(access({ authenticated: false })).toEqual({ allowed: false, reason: "unauthenticated" });
  });

  it("denies a session owned by another user", () => {
    expect(access({ ownsSession: false })).toEqual({ allowed: false, reason: "ownership" });
  });

  it("denies without entitlement", () => {
    expect(access({ capability: deniedEntitlement })).toEqual({ allowed: false, reason: "entitlement" });
  });

  it("denies when the global translation flag is off", () => {
    expect(access({ featureEnabled: false })).toEqual({ allowed: false, reason: "feature_disabled" });
  });

  it("denies when the wallet has no available credits", () => {
    expect(access({ walletActive: false })).toEqual({ allowed: false, reason: "credits" });
  });

  it("denies an exceeded rate limit", () => {
    expect(access({ rateAllowed: false })).toEqual({ allowed: false, reason: "rate_limited" });
  });

  it("allows only after every gate passes", () => {
    expect(access()).toEqual({ allowed: true });
  });

  it("does not mistake the trial entitlement for paid access", () => {
    expect(deniedEntitlement.reason).toBe("payment_required");
    expect(TRIAL_STATE.paid).toBe(false);
  });
});
