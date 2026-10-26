/**
 * CORE / Packages — economia dos pacotes (regras puras, sem banco).
 *
 * Custo do fornecedor, margem e preço são configuração administrativa
 * (admin_settings.cost_estimates). Nenhum custo histórico é tratado como
 * custo real comprovado: o administrador informa o custo efetivo observado.
 */
export interface PricingConfig {
  currency: string;
  /** Custo por minuto de áudio de entrada (centavos, pode ter fração). */
  providerCostPerAudioMinuteCents: number | null;
  providerOutputTextCostCents: number | null;
  providerOutputAudioCostCents: number | null;
  /** Custo efetivo por minuto traduzido usado nos cálculos (centavos). */
  estimatedEffectiveCostPerMinuteCents: number | null;
  targetMarginPercent: number;
  minimumMarginPercent: number;
  /* ─── PricingEngine: componentes de custo configuráveis pelo admin ─── */
  /** Custo Azure por minuto informado pelo administrador (estimado). */
  azureCostPerMinuteCents: number | null;
  /** Custo Azure observado (faturas reais), para confronto. */
  azureObservedCostPerMinuteCents: number | null;
  /** Infraestrutura/plataforma (Lovable e afins) por minuto. */
  infraCostPerMinuteCents: number | null;
  /** Outros custos variáveis por minuto. */
  otherCostPerMinuteCents: number | null;
  /** Taxa percentual do meio de pagamento (Stripe). */
  paymentFeePercent: number;
  /** Taxa fixa do meio de pagamento, por transação (centavos). */
  paymentFeeFixedCents: number;
}

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  currency: "BRL",
  providerCostPerAudioMinuteCents: null,
  providerOutputTextCostCents: null,
  providerOutputAudioCostCents: null,
  estimatedEffectiveCostPerMinuteCents: null,
  targetMarginPercent: 60,
  minimumMarginPercent: 40,
  azureCostPerMinuteCents: null,
  azureObservedCostPerMinuteCents: null,
  infraCostPerMinuteCents: null,
  otherCostPerMinuteCents: null,
  paymentFeePercent: 0,
  paymentFeeFixedCents: 0,
};

function num(v: unknown, min = 0, max = 1_000_000): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

/** Normaliza o que está guardado, sem confiar no formato. */
export function resolvePricingConfig(stored: unknown): PricingConfig {
  const raw = (stored ?? {}) as Record<string, unknown>;
  const d = DEFAULT_PRICING_CONFIG;
  return {
    currency: typeof raw["currency"] === "string" && /^[A-Z]{3}$/.test(raw["currency"]) ? raw["currency"] : d.currency,
    providerCostPerAudioMinuteCents: num(raw["provider_cost_per_audio_minute_cents"]),
    providerOutputTextCostCents: num(raw["provider_output_text_cost_cents"]),
    providerOutputAudioCostCents: num(raw["provider_output_audio_cost_cents"]),
    estimatedEffectiveCostPerMinuteCents: num(raw["estimated_effective_cost_per_minute_cents"]),
    targetMarginPercent: num(raw["platform_target_margin_percent"], 0, 99) ?? d.targetMarginPercent,
    minimumMarginPercent: num(raw["minimum_margin_percent"], 0, 99) ?? d.minimumMarginPercent,
    azureCostPerMinuteCents: num(raw["azure_cost_per_minute_cents"]),
    azureObservedCostPerMinuteCents: num(raw["azure_observed_cost_per_minute_cents"]),
    infraCostPerMinuteCents: num(raw["infra_cost_per_minute_cents"]),
    otherCostPerMinuteCents: num(raw["other_cost_per_minute_cents"]),
    paymentFeePercent: num(raw["payment_fee_percent"], 0, 50) ?? d.paymentFeePercent,
    paymentFeeFixedCents: num(raw["payment_fee_fixed_cents"], 0, 100_000) ?? d.paymentFeeFixedCents,
  };
}

export function pricingConfigToJson(c: PricingConfig): Record<string, unknown> {
  return {
    currency: c.currency,
    provider_cost_per_audio_minute_cents: c.providerCostPerAudioMinuteCents,
    provider_output_text_cost_cents: c.providerOutputTextCostCents,
    provider_output_audio_cost_cents: c.providerOutputAudioCostCents,
    estimated_effective_cost_per_minute_cents: c.estimatedEffectiveCostPerMinuteCents,
    platform_target_margin_percent: c.targetMarginPercent,
    minimum_margin_percent: c.minimumMarginPercent,
    azure_cost_per_minute_cents: c.azureCostPerMinuteCents,
    azure_observed_cost_per_minute_cents: c.azureObservedCostPerMinuteCents,
    infra_cost_per_minute_cents: c.infraCostPerMinuteCents,
    other_cost_per_minute_cents: c.otherCostPerMinuteCents,
    payment_fee_percent: c.paymentFeePercent,
    payment_fee_fixed_cents: c.paymentFeeFixedCents,
  };
}


export interface PackageEconomics {
  revenueCents: number;
  minutes: number;
  pricePerMinuteCents: number;
  costPerMinuteCents: number | null;
  estimatedCostCents: number | null;
  estimatedGrossProfitCents: number | null;
  /** Margem sobre a receita (não é markup). */
  marginPercent: number | null;
  /** Menor preço/min que respeita a margem mínima. */
  minimumPricePerMinuteCents: number | null;
  belowMinimumMargin: boolean;
}

/**
 * Receita = preço; Custo = minutos × custo efetivo/min;
 * Lucro bruto = Receita − Custo; Margem = Lucro / Receita × 100.
 */
export function computeEconomics(
  pkg: { minutes: number; amountCents: number },
  config: PricingConfig,
): PackageEconomics {
  const minutes = Math.max(0, pkg.minutes);
  const revenue = Math.max(0, pkg.amountCents);
  const cpm = config.estimatedEffectiveCostPerMinuteCents;
  const pricePerMinute = minutes > 0 ? revenue / minutes : 0;
  if (cpm == null) {
    return {
      revenueCents: revenue,
      minutes,
      pricePerMinuteCents: pricePerMinute,
      costPerMinuteCents: null,
      estimatedCostCents: null,
      estimatedGrossProfitCents: null,
      marginPercent: null,
      minimumPricePerMinuteCents: null,
      belowMinimumMargin: false,
    };
  }
  const cost = Math.round(minutes * cpm);
  const profit = revenue - cost;
  const margin = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : null;
  const minPrice = cpm / (1 - config.minimumMarginPercent / 100);
  return {
    revenueCents: revenue,
    minutes,
    pricePerMinuteCents: pricePerMinute,
    costPerMinuteCents: cpm,
    estimatedCostCents: cost,
    estimatedGrossProfitCents: profit,
    marginPercent: margin,
    minimumPricePerMinuteCents: minPrice,
    belowMinimumMargin: margin == null || margin < config.minimumMarginPercent,
  };
}

export type PublishDecision =
  | { allowed: true; override: boolean }
  | { allowed: false; reason: "below_minimum_margin" | "override_reason_required" };

/**
 * Pacote ativo abaixo da margem mínima só é publicado com override explícito
 * e motivo (auditado). Pacote inativo sempre pode ser salvo.
 */
export function decidePublish(
  econ: PackageEconomics,
  input: { active: boolean; override?: boolean; overrideReason?: string | null },
): PublishDecision {
  if (!input.active || !econ.belowMinimumMargin) return { allowed: true, override: false };
  if (!input.override) return { allowed: false, reason: "below_minimum_margin" };
  if (!input.overrideReason || input.overrideReason.trim().length < 10) {
    return { allowed: false, reason: "override_reason_required" };
  }
  return { allowed: true, override: true };
}

/* ───────────────────────── PricingEngine (TRAVA 2) ─────────────────────────
 * Recalcular é sempre permitido; PUBLICAR preço público exige confirmação
 * explícita do Super Admin. AUTO_MARGIN_ENABLED=false no MVP: nenhuma
 * mudança de custo altera automaticamente os preços publicados.
 */

export interface CostBreakdown {
  /** Custo variável por minuto usado na projeção (centavos). */
  costPerMinuteCents: number | null;
  azurePerMinuteCents: number | null;
  infraPerMinuteCents: number | null;
  otherPerMinuteCents: number | null;
  /** Diferença entre o custo Azure observado e o estimado (centavos/min). */
  azureVarianceCents: number | null;
}

/**
 * Custo administrativo vigente. Preferência: componentes detalhados;
 * na ausência deles, o custo efetivo único informado pelo administrador.
 * Nenhum valor histórico presumido entra aqui.
 */
export function resolveCostBreakdown(config: PricingConfig): CostBreakdown {
  const azure = config.azureCostPerMinuteCents;
  const infra = config.infraCostPerMinuteCents;
  const other = config.otherCostPerMinuteCents;
  const hasComponents = azure != null || infra != null || other != null;
  const componentSum = (azure ?? 0) + (infra ?? 0) + (other ?? 0);
  return {
    costPerMinuteCents: hasComponents ? componentSum : config.estimatedEffectiveCostPerMinuteCents,
    azurePerMinuteCents: azure,
    infraPerMinuteCents: infra,
    otherPerMinuteCents: other,
    azureVarianceCents:
      azure == null || config.azureObservedCostPerMinuteCents == null
        ? null
        : Math.round((config.azureObservedCostPerMinuteCents - azure) * 100) / 100,
  };
}

export interface PricingProjection {
  minutes: number;
  currentPriceCents: number;
  currentPricePerMinuteCents: number;
  /** Custo total estimado do pacote (variável + taxa do meio de pagamento). */
  totalCostCents: number | null;
  variableCostCents: number | null;
  paymentFeeCents: number | null;
  marginPercent: number | null;
  minimumMarginPercent: number;
  targetMarginPercent: number;
  /** Menor preço que respeita a margem mínima. */
  minimumSafePriceCents: number | null;
  /** Preço que atinge a margem alvo. */
  recommendedPriceCents: number | null;
  belowMinimumMargin: boolean;
}

function priceForMargin(
  minutes: number,
  costPerMinute: number,
  feePercent: number,
  feeFixed: number,
  marginPercent: number,
): number | null {
  const denominator = 1 - feePercent / 100 - marginPercent / 100;
  if (denominator <= 0) return null;
  return Math.ceil((minutes * costPerMinute + feeFixed) / denominator);
}

/** Projeção completa de um pacote: custo → margem → preço mínimo → recomendado. */
export function projectPackagePricing(
  pkg: { minutes: number; amountCents: number },
  config: PricingConfig,
): PricingProjection {
  const minutes = Math.max(0, pkg.minutes);
  const price = Math.max(0, pkg.amountCents);
  const cpm = resolveCostBreakdown(config).costPerMinuteCents;
  const base: PricingProjection = {
    minutes,
    currentPriceCents: price,
    currentPricePerMinuteCents: minutes > 0 ? price / minutes : 0,
    totalCostCents: null,
    variableCostCents: null,
    paymentFeeCents: null,
    marginPercent: null,
    minimumMarginPercent: config.minimumMarginPercent,
    targetMarginPercent: config.targetMarginPercent,
    minimumSafePriceCents: null,
    recommendedPriceCents: null,
    belowMinimumMargin: false,
  };
  if (cpm == null) return base;

  const variable = minutes * cpm;
  const fee = (price * config.paymentFeePercent) / 100 + config.paymentFeeFixedCents;
  const total = variable + fee;
  const margin = price > 0 ? Math.round(((price - total) / price) * 1000) / 10 : null;
  return {
    ...base,
    variableCostCents: Math.round(variable),
    paymentFeeCents: Math.round(fee),
    totalCostCents: Math.round(total),
    marginPercent: margin,
    minimumSafePriceCents: priceForMargin(
      minutes, cpm, config.paymentFeePercent, config.paymentFeeFixedCents, config.minimumMarginPercent,
    ),
    recommendedPriceCents: priceForMargin(
      minutes, cpm, config.paymentFeePercent, config.paymentFeeFixedCents, config.targetMarginPercent,
    ),
    belowMinimumMargin: margin == null || margin < config.minimumMarginPercent,
  };
}

export type PriceApplication =
  | { apply: true; reason: "admin_confirmed" }
  | { apply: false; reason: "auto_margin_disabled" | "not_confirmed" | "no_recommendation" };

/**
 * Publicar preço recomendado: só com AUTO_MARGIN ligado (automático) OU com
 * confirmação explícita do Super Admin. Mudança de custo, sozinha, nunca
 * publica preço novo.
 */
export function decidePriceApplication(input: {
  recommendedPriceCents: number | null;
  autoMarginEnabled: boolean;
  adminConfirmed: boolean;
}): PriceApplication {
  if (input.recommendedPriceCents == null) return { apply: false, reason: "no_recommendation" };
  if (input.adminConfirmed) return { apply: true, reason: "admin_confirmed" };
  if (!input.autoMarginEnabled) return { apply: false, reason: "auto_margin_disabled" };
  return { apply: false, reason: "not_confirmed" };
}

/* ─── Alerta de risco de margem (inclui bônus de indicação e taxa de pagamento) ─── */
export type RiskLevel = "ok" | "attention" | "critical" | "unknown";

export interface PackageRisk {
  level: RiskLevel;
  bonusMinutes: number;
  /** Custo total no pior caso: (minutos + bônus) × custo/min + taxa de pagamento. */
  worstCaseCostCents: number | null;
  worstCaseProfitCents: number | null;
  worstCaseMarginPercent: number | null;
}

/**
 * Pior caso de uma venda: o cliente usa todos os minutos + bônus de indicação.
 * critical: prejuízo ou abaixo da margem mínima; attention: abaixo da margem alvo.
 */
export function assessPackageRisk(
  pkg: { minutes: number; amountCents: number },
  config: PricingConfig,
  bonusMinutes: number,
): PackageRisk {
  const cpm = resolveCostBreakdown(config).costPerMinuteCents;
  const revenue = Math.max(0, pkg.amountCents);
  if (cpm == null || revenue === 0) {
    return { level: "unknown", bonusMinutes, worstCaseCostCents: null, worstCaseProfitCents: null, worstCaseMarginPercent: null };
  }
  const fee = revenue * (config.paymentFeePercent / 100) + config.paymentFeeFixedCents;
  const cost = Math.round((Math.max(0, pkg.minutes) + Math.max(0, bonusMinutes)) * cpm + fee);
  const profit = revenue - cost;
  const margin = Math.round((profit / revenue) * 1000) / 10;
  const level: RiskLevel =
    profit <= 0 || margin < config.minimumMarginPercent ? "critical"
      : margin < config.targetMarginPercent ? "attention" : "ok";
  return { level, bonusMinutes, worstCaseCostCents: cost, worstCaseProfitCents: profit, worstCaseMarginPercent: margin };
}
