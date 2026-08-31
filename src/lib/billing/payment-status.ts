/**
 * Máquina de estados de pagamento (única fonte de verdade).
 *
 * CREATED → PENDING_PAYMENT → PIX_AVAILABLE → PAID
 * Alternativos: FAILED, EXPIRED, CANCELED, REFUNDED, UNAVAILABLE
 *
 * Somente PAID concede entitlement. Cobrança criada NÃO é pagamento.
 */
export const PAYMENT_STATES = [
  "CREATED",
  "PENDING_PAYMENT",
  "PIX_AVAILABLE",
  "PAID",
  "FAILED",
  "EXPIRED",
  "CANCELED",
  "REFUNDED",
  "UNAVAILABLE",
] as const;

export type PaymentState = (typeof PAYMENT_STATES)[number];

/** Valor persistido em payments.status (minúsculo, compatível com o histórico). */
export function toDbStatus(state: PaymentState): string {
  switch (state) {
    case "PAID":
      return "paid";
    case "FAILED":
      return "failed";
    case "EXPIRED":
      return "expired";
    case "CANCELED":
      return "cancelled";
    case "REFUNDED":
      return "refunded";
    case "UNAVAILABLE":
      return "unavailable";
    case "PIX_AVAILABLE":
      return "pix_available";
    case "CREATED":
      return "created";
    default:
      return "pending";
  }
}

export function fromDbStatus(status: string | null | undefined): PaymentState {
  switch ((status ?? "").toLowerCase()) {
    case "paid":
      return "PAID";
    case "failed":
      return "FAILED";
    case "expired":
      return "EXPIRED";
    case "cancelled":
    case "canceled":
      return "CANCELED";
    case "refunded":
      return "REFUNDED";
    case "unavailable":
      return "UNAVAILABLE";
    case "pix_available":
      return "PIX_AVAILABLE";
    case "created":
      return "CREATED";
    default:
      return "PENDING_PAYMENT";
  }
}

/** Mapeia status brutos dos provedores para o estado interno. */
export function mapProviderStatus(provider: string, raw: string | null | undefined): PaymentState {
  const value = (raw ?? "").toLowerCase();
  if (provider === "efi") {
    switch (value) {
      case "paid":
      case "settled":
      case "link_paid":
        return "PAID";
      case "canceled":
      case "cancelled":
        return "CANCELED";
      case "refunded":
      case "contested":
        return "REFUNDED";
      case "expired":
        return "EXPIRED";
      case "unpaid":
        return "FAILED";
      case "waiting":
      case "new":
      case "link":
        return "PENDING_PAYMENT";
      default:
        return "PENDING_PAYMENT";
    }
  }
  switch (value) {
    case "paid":
    case "succeeded":
    case "complete":
      return "PAID";
    case "canceled":
    case "cancelled":
      return "CANCELED";
    case "expired":
      return "EXPIRED";
    default:
      return "PENDING_PAYMENT";
  }
}

/** Estados finais — não devem ser reabertos nem reaproveitados. */
export function isTerminal(state: PaymentState): boolean {
  return ["PAID", "FAILED", "EXPIRED", "CANCELED", "REFUNDED"].includes(state);
}

/** Único gatilho de entitlement. */
export function grantsEntitlement(state: PaymentState): boolean {
  return state === "PAID";
}
