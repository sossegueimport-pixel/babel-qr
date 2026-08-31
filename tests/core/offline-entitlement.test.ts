import { describe, expect, it } from "vitest";
import {
  evaluateOfflineEligibility,
  offlineBlockMessage,
  type OfflineSource,
} from "@/lib/core/offline/eligibility";
import {
  appendUsage,
  isClockTampered,
  totalsFromChain,
  verifyUsageChain,
  type OfflineUsageRecord,
} from "@/lib/core/offline/counter";
import { canonicalize, verifyOfflineLicense, type OfflineLicensePayload } from "@/lib/core/offline/license";

const NOW = new Date("2026-01-10T12:00:00.000Z");

function source(over: Partial<OfflineSource> = {}): OfflineSource {
  return {
    kind: "daily_pass",
    paid: true,
    startsAt: "2026-01-10T08:00:00.000Z",
    endsAt: "2026-01-11T08:00:00.000Z",
    status: "active",
    ...over,
  };
}

describe("elegibilidade offline (só pacote pago)", () => {
  it("bloqueia demonstração e conta sem pacote", () => {
    expect(evaluateOfflineEligibility(source({ kind: "demo", paid: false }), NOW)).toEqual({
      eligible: false,
      reason: "not_paid",
    });
    expect(evaluateOfflineEligibility(source({ kind: "trial", paid: false }), NOW)).toEqual({
      eligible: false,
      reason: "not_paid",
    });
  });

  it("bloqueia pacote não pago mesmo que o checkout tenha sido iniciado", () => {
    expect(evaluateOfflineEligibility(source({ paid: false }), NOW).eligible).toBe(false);
  });

  it("libera passe diário, 2/3 dias, semanal, mensal e assinatura", () => {
    for (const kind of ["daily_pass", "multi_day_pass", "weekly_pass", "monthly_pass"] as const) {
      expect(evaluateOfflineEligibility(source({ kind }), NOW).eligible).toBe(true);
    }
    expect(
      evaluateOfflineEligibility(source({ kind: "subscription", endsAt: null }), NOW),
    ).toEqual({ eligible: true, source: "subscription", validUntil: null });
  });

  it("créditos seguem a regra do plano", () => {
    expect(
      evaluateOfflineEligibility(source({ kind: "credits", creditMinutes: 30 }), NOW).eligible,
    ).toBe(true);
    expect(evaluateOfflineEligibility(source({ kind: "credits", creditMinutes: 0 }), NOW)).toEqual({
      eligible: false,
      reason: "no_credits",
    });
  });

  it("bloqueia expirado e revoga estorno, cancelamento e fraude", () => {
    expect(
      evaluateOfflineEligibility(source({ endsAt: "2026-01-09T00:00:00.000Z" }), NOW).eligible,
    ).toBe(false);
    expect(evaluateOfflineEligibility(source({ status: "refunded" }), NOW)).toEqual({
      eligible: false,
      reason: "refunded",
    });
    expect(evaluateOfflineEligibility(source({ status: "cancelled" }), NOW)).toEqual({
      eligible: false,
      reason: "cancelled",
    });
    expect(evaluateOfflineEligibility(source({ status: "fraud" }), NOW)).toEqual({
      eligible: false,
      reason: "fraud",
    });
  });

  it("explica o bloqueio sem jargão", () => {
    expect(offlineBlockMessage("not_paid")).toContain("pacotes pagos");
  });
});

describe("contador local antifraude", () => {
  async function chainOf(n: number) {
    let chain: OfflineUsageRecord[] = [];
    for (let i = 0; i < n; i++) {
      const rec = await appendUsage(chain, {
        licenseId: "lic_1",
        deviceId: "dev-1",
        sessionId: `s${i}`,
        startedAt: `2026-01-10T1${i}:00:00.000Z`,
        endedAt: `2026-01-10T1${i}:05:00.000Z`,
        durationSeconds: 300,
        languagePair: "pt-BR:en-US",
      });
      chain = [...chain, rec];
    }
    return chain;
  }

  it("aceita cadeia íntegra e soma o consumo", async () => {
    const chain = await chainOf(3);
    expect(await verifyUsageChain(chain, "dev-1")).toEqual({ valid: true });
    expect(totalsFromChain(chain)).toEqual({
      sessions: 3,
      minutes: 15,
      lastEndedAt: "2026-01-10T12:05:00.000Z",
    });
  });

  it("detecta registro adulterado, apagado e aparelho trocado", async () => {
    const chain = await chainOf(3);
    const tampered = [...chain];
    tampered[1] = { ...tampered[1]!, durationSeconds: 1 };
    expect(await verifyUsageChain(tampered, "dev-1")).toEqual({
      valid: false,
      reason: "broken_chain",
    });
    expect(await verifyUsageChain([chain[0]!, chain[2]!], "dev-1")).toEqual({
      valid: false,
      reason: "bad_sequence",
    });
    expect(await verifyUsageChain(chain, "dev-2")).toEqual({
      valid: false,
      reason: "device_mismatch",
    });
  });

  it("detecta relógio atrasado", () => {
    const totals = { sessions: 1, minutes: 5, lastEndedAt: "2026-01-10T12:05:00.000Z" };
    expect(isClockTampered(new Date("2026-01-09T00:00:00.000Z"), totals)).toBe(true);
    expect(isClockTampered(new Date("2026-01-10T12:06:00.000Z"), totals)).toBe(false);
  });
});

describe("licença com limite de uso", () => {
  async function signed(limits?: OfflineLicensePayload["limits"]) {
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
      "sign",
      "verify",
    ]);
    const payload: OfflineLicensePayload = {
      licenseId: "lic_1",
      userId: "u1",
      organizationId: "org1",
      plan: "daily_pass",
      deviceId: "dev-1",
      languages: ["pt-BR", "en-US"],
      validFrom: "2026-01-01T00:00:00.000Z",
      validUntil: "2026-02-01T00:00:00.000Z",
      nonce: "n1",
      ...(limits ? { limits } : {}),
    };
    const sig = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      pair.privateKey,
      new TextEncoder().encode(canonicalize(payload)),
    );
    const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    return {
      license: { payload, signature: b64, algorithm: "ECDSA_P256_SHA256" as const },
      publicKeyJwk: await crypto.subtle.exportKey("jwk", pair.publicKey),
    };
  }

  it("bloqueia quando o limite do plano acaba", async () => {
    const { license, publicKeyJwk } = await signed({ maxSessions: 2 });
    const res = await verifyOfflineLicense(license, {
      publicKeyJwk,
      deviceId: "dev-1",
      now: NOW,
      usage: { sessions: 2, minutes: 4, lastEndedAt: "2026-01-10T11:00:00.000Z" },
    });
    expect(res).toEqual({ valid: false, reason: "usage_exhausted" });
  });

  it("invalida cadeia quebrada e relógio adulterado", async () => {
    const { license, publicKeyJwk } = await signed();
    expect(
      await verifyOfflineLicense(license, {
        publicKeyJwk,
        deviceId: "dev-1",
        now: NOW,
        usageChainValid: false,
      }),
    ).toEqual({ valid: false, reason: "chain_broken" });
    expect(
      await verifyOfflineLicense(license, {
        publicKeyJwk,
        deviceId: "dev-1",
        now: new Date("2026-01-05T00:00:00.000Z"),
        usage: { sessions: 1, minutes: 5, lastEndedAt: "2026-01-09T00:00:00.000Z" },
      }),
    ).toEqual({ valid: false, reason: "clock_tampered" });
  });

  it("permite uso dentro do limite", async () => {
    const { license, publicKeyJwk } = await signed({ maxMinutes: 60 });
    const res = await verifyOfflineLicense(license, {
      publicKeyJwk,
      deviceId: "dev-1",
      now: NOW,
      usage: { sessions: 1, minutes: 10, lastEndedAt: "2026-01-10T11:00:00.000Z" },
      usageChainValid: true,
    });
    expect(res.valid).toBe(true);
  });
});
