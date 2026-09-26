export interface CheckoutRequest {
  merchantId: string;
  merchantName: string;
  merchantEmail?: string | null;
  planCode: string;
  planName: string;
  planKind: "monthly" | "pass";
  currency: string;
  amountCents: number;
  externalPriceId?: string | null;
  correlationId: string;
  returnUrl: string;
  /** Idempotência: cobrança já criada no provedor para esta tentativa. */
  existingExternalId?: string | null;
  /** Identidade financeira canônica: a carteira é da conta autenticada. */
  userId?: string | null;
  /** Pedido comercial que originou a cobrança (raiz da conciliação). */
  orderId?: string | null;
  /** País de cobrança (ISO-2), usado para habilitar métodos locais. */
  billingCountry?: string | null;
}

export interface CheckoutResult {
  /** URL para onde o comerciante deve ser enviado, quando existir. */
  checkoutUrl: string | null;
  /** Identificador do pagamento/checkout no provedor. */
  externalId: string | null;
  /** Dados adicionais e não sensíveis (ex.: copia-e-cola do Pix). */
  details?: Record<string, string>;
  status: "pending" | "requires_configuration";
  message?: string;
}

/** Contrato comum. Adicionar novos PSPs = implementar esta interface. */
export interface PaymentProvider {
  readonly id: string;
  isConfigured(): boolean | Promise<boolean>;
  /** Ambiente configurado (homologation | production). */
  environment?(): string | Promise<string>;
  createCheckout(req: CheckoutRequest): Promise<CheckoutResult>;
  verifyWebhook(
    rawBody: string,
    headers: Headers,
  ): Promise<
    | { ok: true; eventId: string; eventType: string; data: Record<string, unknown> }
    | { ok: false; reason: string }
  >;
  /** Opcional: resolve uma notificação opaca em um externalId pago. */
  resolveNotification?(token: string): Promise<string | null>;
  /** Opcional: consulta o status bruto do pagamento no provedor. */
  fetchStatus?(externalId: string): Promise<string | null>;
}
