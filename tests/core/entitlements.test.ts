import { describe, expect, it } from "vitest";
import {
  canStartSession,
  isActive,
  trialEntitlement,
  type Entitlement,
} from "@/lib/core/entitlements";

const now = new Date("2026-01-10T12:00:00Z");

const pass: Entitlement = {
  kind: "pass",
  organizationId: "org-a",
  planCode: "DAILY_PASS",
  startsAt: "2026-01-10T08:00:00Z",
  endsAt: "2026-01-11T08:00:00Z",
  limits: {
    monthlyMinutes: 120,
    dailyMinutes: 60,
    maxSessionMinutes: 15,
    maxConcurrentSessions: 2,
  },
};

const zeroUsage = { monthMinutes: 0, dayMinutes: 0, activeSessions: 0 };

describe("Entitlements", () => {
  it("passe válido autoriza sessão", () => {
    expect(canStartSession(pass, zeroUsage, now)).toEqual({ allowed: true, maxSessionMinutes: 15 });
  });

  it("passe expirado não autoriza (pagamento antigo não vira sessão)", () => {
    const expired = { ...pass, endsAt: "2026-01-10T11:00:00Z" };
    expect(isActive(expired, now)).toBe(false);
    expect(canStartSession(expired, zeroUsage, now)).toEqual({ allowed: false, reason: "expired" });
  });

  it("entitlement futuro ainda não vale", () => {
    expect(isActive({ ...pass, startsAt: "2026-01-11T00:00:00Z" }, now)).toBe(false);
  });

  it("bloqueia por cota mensal, diária e concorrência", () => {
    expect(canStartSession(pass, { ...zeroUsage, monthMinutes: 120 }, now)).toEqual({
      allowed: false,
      reason: "monthly_quota",
    });
    expect(canStartSession(pass, { ...zeroUsage, dayMinutes: 60 }, now)).toEqual({
      allowed: false,
      reason: "daily_quota",
    });
    expect(canStartSession(pass, { ...zeroUsage, activeSessions: 2 }, now)).toEqual({
      allowed: false,
      reason: "concurrency",
    });
  });

  it("assinatura sem data final permanece ativa", () => {
    expect(isActive({ ...pass, kind: "subscription", endsAt: null }, now)).toBe(true);
  });

  it("trial existe e é limitado", () => {
    const trial = trialEntitlement("org-a", now);
    expect(isActive(trial, now)).toBe(true);
    expect(canStartSession(trial, { monthMinutes: 60, dayMinutes: 0, activeSessions: 0 }, now)).toEqual({
      allowed: false,
      reason: "monthly_quota",
    });
  });
});
