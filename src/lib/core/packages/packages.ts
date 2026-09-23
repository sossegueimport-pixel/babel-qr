/**
 * CORE / Packages — pacote pré-pago de minutos (regras puras).
 *
 * Pacote NÃO é uma tabela nova: é o plano de tipo `pass` (minutos + validade)
 * com o preço vindo de `plan_prices`. Aqui vive só a matemática e o contrato
 * tipado; a leitura no banco fica em packages.server.ts e o preço é sempre
 * resolvido no servidor — o navegador só informa qual pacote quer.
 */
export interface MinutePackage {
  id: string;
  code: string;
  name: string;
  minutes: number;
  /** Validade do crédito, em horas (o pacote não é assinatura). */
  validityHours: number;
  currency: string;
  amountCents: number;
  provider: string;
  externalPriceId: string | null;
  /** Custo estimado do fornecedor para o pacote inteiro, em centavos. */
  estimatedProviderCostCents: number | null;
  featured: boolean;
  sortOrder: number;
  active: boolean;
}

/** Preço por minuto em centavos (não arredonda para não distorcer margem). */
export function pricePerMinuteCents(pkg: Pick<MinutePackage, "minutes" | "amountCents">): number {
  if (pkg.minutes <= 0) return 0;
  return pkg.amountCents / pkg.minutes;
}

/** Margem estimada em centavos; `null` quando o custo não foi informado. */
export function estimatedMarginCents(
  pkg: Pick<MinutePackage, "amountCents" | "estimatedProviderCostCents">,
): number | null {
  if (pkg.estimatedProviderCostCents == null) return null;
  return pkg.amountCents - pkg.estimatedProviderCostCents;
}

/** Margem estimada em percentual do preço; `null` sem custo ou sem preço. */
export function estimatedMarginPercent(
  pkg: Pick<MinutePackage, "amountCents" | "estimatedProviderCostCents">,
): number | null {
  const margin = estimatedMarginCents(pkg);
  if (margin == null || pkg.amountCents <= 0) return null;
  return Math.round((margin / pkg.amountCents) * 1000) / 10;
}

/** Vitrine: só pacotes ativos, na ordem definida pelo administrador. */
export function showcase(packages: readonly MinutePackage[]): MinutePackage[] {
  return packages
    .filter((p) => p.active && p.minutes > 0 && p.amountCents > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.minutes - b.minutes);
}

/**
 * Autoridade de preço: o cliente manda o código do pacote, o servidor
 * responde quanto custa e quantos minutos entrega. Nunca o contrário.
 */
export function resolvePackage(
  packages: readonly MinutePackage[],
  code: string,
): MinutePackage | null {
  return showcase(packages).find((p) => p.code === code) ?? null;
}
