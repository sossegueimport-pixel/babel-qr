import { describe, expect, it } from "vitest";
import { resolvePaymentProvider } from "@/lib/billing/provider-resolver";
import { buildUsageRecord, usageThresholdState } from "@/lib/core/usage";

describe("BillingService — roteamento de provedor", () => {
  it("Brasil cobra via Efí/Pix", () => {
    const r = resolvePaymentProvider({ merchantCountry: "BR", planCode: "DAILY_PASS" });
    expect(r.provider).toBe("efi");
    expect(r.paymentMethod).toBe("pix");
    expect(r.currency).toBe("BRL");
  });

  it("fora do Brasil cobra via Stripe com cartão", () => {
    const us = resolvePaymentProvider({ merchantCountry: "US", planCode: "DAILY_PASS" });
    expect(us.provider).toBe("stripe");
    expect(us.paymentMethod).toBe("card");

    const pt = resolvePaymentProvider({ merchantCountry: "PT", planCode: "MONTHLY" });
    expect(pt.provider).toBe("stripe");
  });

  it("Efí nunca resolve para cartão mesmo se solicitado", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "BR",
      planCode: "DAILY_PASS",
      paymentMethod: "card",
    });
    expect(r.provider).toBe("efi");
    expect(r.paymentMethod).toBe("pix");
  });

  it("Stripe não tenta Pix", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "US",
      planCode: "DAILY_PASS",
      paymentMethod: "pix",
    });
    expect(r.paymentMethod).toBe("card");
  });

  it("país de cobrança sobrepõe o país do cadastro", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "BR",
      billingCountry: "US",
      planCode: "MONTHLY",
    });
    expect(r.provider).toBe("stripe");
  });
});

describe("UsageService — medição", () => {
  it("mede duração e unidades sem armazenar conteúdo da conversa", () => {
    const rec = buildUsageRecord({
      organizationId: "org-a",
      sessionId: "s1",
      startedAt: new Date("2026-01-01T10:00:00Z"),
      endedAt: new Date("2026-01-01T10:03:30Z"),
      sourceLanguage: "pt-BR",
      targetLanguage: "en-US",
      provider: "azure",
    });
    expect(rec.durationSeconds).toBe(210);
    expect(rec.billableUnits).toBe(4);
    expect(rec.estimatedCostCents).toBeGreaterThan(0);
    expect(Object.keys(rec)).not.toContain("transcript");
  });

  it("nunca gera duração negativa", () => {
    const rec = buildUsageRecord({
      organizationId: null,
      sessionId: "s2",
      startedAt: new Date("2026-01-01T10:05:00Z"),
      endedAt: new Date("2026-01-01T10:00:00Z"),
      sourceLanguage: "pt-BR",
      targetLanguage: "es-ES",
      provider: "azure",
    });
    expect(rec.durationSeconds).toBe(0);
  });

  it("alerta em 80% e bloqueia em 100% do limite", () => {
    expect(usageThresholdState(10, 100)).toBe("ok");
    expect(usageThresholdState(85, 100)).toBe("warning");
    expect(usageThresholdState(100, 100)).toBe("blocked");
  });
});
