/**
 * CORE / Credits — contratos tipados do livro-caixa de minutos.
 *
 * Regra: todo movimento de minutos (entrada ou saída) tem um tipo fechado,
 * uma origem identificável e uma chave idempotente. Não existe crédito sem
 * origem nem débito sem referência de utilização.
 *
 * A carteira (`credit_grants` + wallet.ts) continua sendo a autoridade de
 * saldo e validade; este ledger é a trilha auditável dos movimentos.
 */
export const CREDIT_TRANSACTION_TYPES = [
  "PURCHASE",
  "TRIAL_GRANT",
  "REFERRAL_BONUS",
  "PROMOTION_BONUS",
  "MANUAL_GRANT",
  "REFUND",
  "ADJUSTMENT",
  "USAGE",
  "REVERSAL",
] as const;

export type CreditTransactionType = (typeof CREDIT_TRANSACTION_TYPES)[number];

/** Tipos que só podem entrar minutos na carteira. */
export const CREDIT_INFLOW_TYPES: readonly CreditTransactionType[] = [
  "PURCHASE",
  "TRIAL_GRANT",
  "REFERRAL_BONUS",
  "PROMOTION_BONUS",
  "MANUAL_GRANT",
  "REFUND",
] as const;

export function isCreditTransactionType(value: unknown): value is CreditTransactionType {
  return (
    typeof value === "string" && (CREDIT_TRANSACTION_TYPES as readonly string[]).includes(value)
  );
}

export function isInflow(type: CreditTransactionType): boolean {
  return CREDIT_INFLOW_TYPES.includes(type);
}

/** Origem do movimento: nunca aceitar lançamento anônimo. */
export interface CreditTransactionReference {
  referenceType: "order" | "session" | "utterance" | "referral" | "promotion" | "admin" | "payment";
  referenceId: string;
}

export interface CreditTransactionInput extends CreditTransactionReference {
  userId: string | null;
  merchantId: string | null;
  grantId?: string | null;
  type: CreditTransactionType;
  /** Sempre positivo na entrada; o sinal é derivado do tipo. */
  seconds: number;
  createdBy?: string | null;
  metadata?: Record<string, string | number | boolean>;
}

/** Sinal determinístico: entrada soma, consumo subtrai. */
export function signedSeconds(type: CreditTransactionType, seconds: number): number {
  const magnitude = Math.abs(Math.floor(seconds));
  if (type === "USAGE" || type === "REVERSAL") return -magnitude;
  if (type === "ADJUSTMENT") return Math.floor(seconds);
  return magnitude;
}

/**
 * Chave idempotente estável: o mesmo movimento, reprocessado por retry,
 * webhook duplicado ou reconexão, nunca lança duas vezes.
 */
export function creditIdempotencyKey(
  type: CreditTransactionType,
  reference: CreditTransactionReference,
  discriminator?: string,
): string {
  return [type, reference.referenceType, reference.referenceId, discriminator ?? ""]
    .filter(Boolean)
    .join(":");
}

/** Origem declarada na concessão (`credit_grants.source`) → tipo do ledger. */
export function transactionTypeForGrantSource(source: string): CreditTransactionType {
  switch (source) {
    case "referral":
    case "referral_bonus":
      return "REFERRAL_BONUS";
    case "promotion":
      return "PROMOTION_BONUS";
    case "manual":
    case "admin":
      return "MANUAL_GRANT";
    case "refund":
      return "REFUND";
    case "trial":
    case "trial_grant":
      return "TRIAL_GRANT";
    default:
      return "PURCHASE";
  }
}

/**
 * Saldo comprado é imune a decisões de trial/risco: apenas PURCHASE e REFUND
 * representam minutos pagos, e nenhuma política de abuso pode removê-los.
 */
export const PURCHASED_CREDIT_TYPES: readonly CreditTransactionType[] = ["PURCHASE", "REFUND"] as const;

export function isPurchasedCredit(type: CreditTransactionType): boolean {
  return PURCHASED_CREDIT_TYPES.includes(type);
}
