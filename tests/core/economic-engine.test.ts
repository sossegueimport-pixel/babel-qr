import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRICING_CONFIG,
  decidePriceApplication,
  projectPackagePricing,
  resolveCostBreakdown,
  resolvePricingConfig,
  pricingConfigToJson,
} from "@/lib/core/packages/pricing";
import {
  DEFAULT_TRIAL_POLICY,
  decideTrialGrant,
  resolveTrialPolicy,
} from "@/lib/core/trial/policy";
import {
  CREDIT_INFLOW_TYPES,
  isPurchasedCredit,
  transactionTypeForGrantSource,
} from "@/lib/core/credits/ledger";
import { FEATURE_FLAG_DEFAULTS } from "@/lib/core/flags";

const config = {
  ...DEFAULT_PRICING_CONFIG,
  azureCostPerMinuteCents: 6,
  infraCostPerMinuteCents: 1,
  otherCostPerMinuteCents: 1,
  paymentFeePercent: 4,
  paymentFeeFixedCents: 39,
  targetMarginPercent: 60,
  minimumMarginPercent: 40,
};

describe("PricingEngine", () => {
  it("soma os componentes de custo administrativos", () => {
    expect(resolveCostBreakdown(config).costPerMinuteCents).toBe(8);
  });

  it("usa o custo efetivo único quando não há componentes", () => {
    const c = { ...DEFAULT_PRICING_CONFIG, estimatedEffectiveCostPerMinuteCents: 12 };
    expect(resolveCostBreakdown(c).costPerMinuteCents).toBe(12);
  });

  it("não presume custo quando o admin não informou nada", () => {
    expect(resolveCostBreakdown(DEFAULT_PRICING_CONFIG).costPerMinuteCents).toBeNull();
    const p = projectPackagePricing({ minutes: 100, amountCents: 3000 }, DEFAULT_PRICING_CONFIG);
    expect(p.marginPercent).toBeNull();
    expect(p.recommendedPriceCents).toBeNull();
  });

  it("deduz custo variável e taxa do pagamento na margem", () => {
    const p = projectPackagePricing({ minutes: 100, amountCents: 3000 }, config);
    expect(p.variableCostCents).toBe(800);
    expect(p.paymentFeeCents).toBe(159);
    expect(p.totalCostCents).toBe(959);
    expect(p.marginPercent).toBeCloseTo(68, 0);
    expect(p.belowMinimumMargin).toBe(false);
  });

  it("calcula preço mínimo seguro e preço recomendado", () => {
    const p = projectPackagePricing({ minutes: 100, amountCents: 3000 }, config);
    expect(p.minimumSafePriceCents).toBe(Math.ceil((800 + 39) / (1 - 0.04 - 0.4)));
    expect(p.recommendedPriceCents).toBe(Math.ceil((800 + 39) / (1 - 0.04 - 0.6)));
    expect(p.minimumSafePriceCents!).toBeLessThan(p.recommendedPriceCents!);
  });

  it("marca pacote abaixo da margem mínima", () => {
    const p = projectPackagePricing({ minutes: 1000, amountCents: 9000 }, config);
    expect(p.belowMinimumMargin).toBe(true);
  });

  it("confronta Azure observado com estimado", () => {
    const b = resolveCostBreakdown({ ...config, azureObservedCostPerMinuteCents: 9 });
    expect(b.azureVarianceCents).toBe(3);
  });

  it("persiste e recarrega a configuração sem perda", () => {
    expect(resolvePricingConfig(pricingConfigToJson(config))).toEqual(config);
  });
});

describe("TRAVA 2 — AUTO MARGIN", () => {
  it("nasce desligada", () => {
    expect(FEATURE_FLAG_DEFAULTS.AUTO_MARGIN_ENABLED).toBe(false);
  });

  it("mudança de custo não publica preço automaticamente", () => {
    expect(
      decidePriceApplication({ recommendedPriceCents: 4000, autoMarginEnabled: false, adminConfirmed: false }),
    ).toEqual({ apply: false, reason: "auto_margin_disabled" });
  });

  it("nem com AUTO MARGIN ligada publica sem confirmação", () => {
    expect(
      decidePriceApplication({ recommendedPriceCents: 4000, autoMarginEnabled: true, adminConfirmed: false }).apply,
    ).toBe(false);
  });

  it("publica apenas com confirmação explícita do admin", () => {
    expect(
      decidePriceApplication({ recommendedPriceCents: 4000, autoMarginEnabled: false, adminConfirmed: true }),
    ).toEqual({ apply: true, reason: "admin_confirmed" });
  });
});

describe("TRAVA 1 — trial e Jev", () => {
  const clean = {
    trialsForAccount: 0,
    trialsForDevice: 0,
    trialsForIp24h: 0,
    daysSinceLastTrial: null,
    emailVerified: true,
  };

  it("concede o trial quando não há sinal objetivo", () => {
    const d = decideTrialGrant(clean);
    expect(d.outcome).toBe("GRANT");
    expect(d.minutes).toBe(2);
  });

  it("Jev HIGH sozinho não nega o trial — apenas manda para revisão", () => {
    const d = decideTrialGrant(clean, DEFAULT_TRIAL_POLICY, {
      decision: "HIGH",
      confidence: 0.99,
      reasons: ["auxiliary"],
      source: "auxiliary",
    } as never);
    expect(d.outcome).toBe("REVIEW");
    expect(d.outcome).not.toBe("DENY");
  });

  it("nega apenas por sinal objetivo determinístico", () => {
    const d = decideTrialGrant({ ...clean, trialsForAccount: 1 });
    expect(d.outcome).toBe("DENY");
    expect(d.reasonCode).toBe("account_limit_reached");
    expect(d.objectiveSignals).toContain("account_limit_reached");
  });

  it("nenhuma decisão de trial toca saldo comprado", () => {
    for (const facts of [clean, { ...clean, trialsForDevice: 5 }]) {
      expect(decideTrialGrant(facts).affectsPurchasedBalance).toBe(false);
    }
    expect(isPurchasedCredit("PURCHASE")).toBe(true);
    expect(isPurchasedCredit("TRIAL_GRANT")).toBe(false);
  });

  it("normaliza a política guardada sem confiar no formato", () => {
    expect(resolveTrialPolicy({ free_minutes: "abc" }).freeMinutes).toBe(2);
    expect(resolveTrialPolicy({ free_minutes: 5 }).freeMinutes).toBe(5);
  });
});

describe("Ledger — trial isolado da compra", () => {
  it("TRIAL_GRANT é entrada, mas não é compra", () => {
    expect(CREDIT_INFLOW_TYPES).toContain("TRIAL_GRANT");
    expect(transactionTypeForGrantSource("trial")).toBe("TRIAL_GRANT");
    expect(transactionTypeForGrantSource("stripe")).toBe("PURCHASE");
  });
});
