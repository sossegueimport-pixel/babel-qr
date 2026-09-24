/**
 * CORE / Billing — modo controlado de cobrança (Etapa 8).
 *
 * Decisão determinística e tipada: se um pedido pode abrir cobrança no
 * provedor e em qual ambiente. Produção exige autorização explícita
 * (REAL_PAYMENTS_ENABLED), independente de PAYMENTS_ENABLED.
 */
export type ProviderEnvironment = "production" | "homologation";

export type PaymentModeDecision =
  | { allowed: true; environment: ProviderEnvironment }
  | { allowed: false; reason: "payments_disabled" | "real_payments_not_authorized" };

export function decidePaymentMode(input: {
  paymentsEnabled: boolean;
  realPaymentsEnabled: boolean;
  environment: ProviderEnvironment;
}): PaymentModeDecision {
  if (!input.paymentsEnabled) return { allowed: false, reason: "payments_disabled" };
  if (input.environment === "production" && !input.realPaymentsEnabled) {
    return { allowed: false, reason: "real_payments_not_authorized" };
  }
  return { allowed: true, environment: input.environment };
}
