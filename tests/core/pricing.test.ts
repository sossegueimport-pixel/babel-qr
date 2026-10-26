import { describe, expect, it } from "bun:test";
import {
  DEFAULT_PRICING_CONFIG,
  computeEconomics,
  decidePublish,
  resolvePricingConfig,
} from "@/lib/core/packages/pricing";

const cfg = { ...DEFAULT_PRICING_CONFIG, estimatedEffectiveCostPerMinuteCents: 9, minimumMarginPercent: 40 };

describe("economia dos pacotes", () => {
  it("calcula margem sobre receita (não markup)", () => {
    const e = computeEconomics({ minutes: 100, amountCents: 3000 }, cfg);
    expect(e.pricePerMinuteCents).toBe(30);
    expect(e.estimatedCostCents).toBe(900);
    expect(e.estimatedGrossProfitCents).toBe(2100);
    expect(e.marginPercent).toBe(70);
    expect(e.belowMinimumMargin).toBe(false);
  });

  it("sem custo informado não inventa margem", () => {
    const e = computeEconomics({ minutes: 100, amountCents: 3000 }, DEFAULT_PRICING_CONFIG);
    expect(e.marginPercent).toBeNull();
    expect(e.belowMinimumMargin).toBe(false);
  });

  it("bloqueia publicação abaixo da margem mínima sem override com motivo", () => {
    const e = computeEconomics({ minutes: 1000, amountCents: 12000 }, cfg); // 12¢/min, 25%
    expect(e.belowMinimumMargin).toBe(true);
    expect(decidePublish(e, { active: true })).toEqual({ allowed: false, reason: "below_minimum_margin" });
    expect(decidePublish(e, { active: true, override: true, overrideReason: "x" })).toEqual({
      allowed: false,
      reason: "override_reason_required",
    });
    expect(decidePublish(e, { active: true, override: true, overrideReason: "promoção de lançamento aprovada" })).toEqual({
      allowed: true,
      override: true,
    });
    expect(decidePublish(e, { active: false })).toEqual({ allowed: true, override: false });
  });

  it("ignora configuração malformada", () => {
    const c = resolvePricingConfig({ estimated_effective_cost_per_minute_cents: "abc", minimum_margin_percent: 150 });
    expect(c.estimatedEffectiveCostPerMinuteCents).toBeNull();
    expect(c.minimumMarginPercent).toBe(DEFAULT_PRICING_CONFIG.minimumMarginPercent);
  });
});

import { assessPackageRisk } from "@/lib/core/packages/pricing";
describe("alerta de risco de margem", () => {
  const c = { ...DEFAULT_PRICING_CONFIG, estimatedEffectiveCostPerMinuteCents: 9, minimumMarginPercent: 40, targetMarginPercent: 60, paymentFeePercent: 0, paymentFeeFixedCents: 0 };
  it("100 min a R$40 com 10 de bônus é seguro", () => {
    const r = assessPackageRisk({ minutes: 100, amountCents: 4000 }, c, 10);
    expect(r.worstCaseCostCents).toBe(990);
    expect(r.level).toBe("ok");
  });
  it("prejuízo é crítico", () => {
    expect(assessPackageRisk({ minutes: 100, amountCents: 500 }, c, 20).level).toBe("critical");
  });
  it("sem custo informado não inventa risco", () => {
    expect(assessPackageRisk({ minutes: 100, amountCents: 4000 }, DEFAULT_PRICING_CONFIG, 10).level).toBe("unknown");
  });
});
