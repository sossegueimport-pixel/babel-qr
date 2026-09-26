import { getCountry } from "./countries";

export type PaymentProviderId = "efi" | "stripe";

export interface ResolverInput {
  merchantCountry: string;
  merchantCurrency?: string;
  billingCountry?: string;
  planCode: string;
  paymentMethod?: "pix" | "card" | "auto";
}

export interface ResolvedProvider {
  provider: PaymentProviderId;
  currency: string;
  priceRegion: string;
  paymentMethod: "pix" | "card";
}

/**
 * MVP: Stripe é o provedor operacional único (Brasil = Pix + cartão;
 * exterior = métodos elegíveis da conta). A implementação Efí permanece
 * preservada no repositório, porém desativada e fora do roteamento: basta
 * ligar esta chave para voltar a rotear o Brasil por Pix/Efí.
 */
export const EFI_ROUTING_ENABLED = false;

/**
 * Único ponto da aplicação que decide o provedor de pagamento.
 * Nenhum outro módulo (e nenhum componente) deve olhar para o país
 * para escolher entre Efí e Stripe.
 */
export function resolvePaymentProvider(input: ResolverInput): ResolvedProvider {
  const country = getCountry(input.billingCountry ?? input.merchantCountry);
  const isBrazil = country.code === "BR";
  const provider: PaymentProviderId = isBrazil && EFI_ROUTING_ENABLED ? "efi" : "stripe";
  const requested = input.paymentMethod ?? "auto";

  // Efí só opera Pix. Stripe aceita Pix no Brasil e cartão em qualquer país.
  let paymentMethod: "pix" | "card";
  if (provider === "efi") {
    paymentMethod = "pix";
  } else if (requested === "auto") {
    paymentMethod = isBrazil ? "pix" : "card";
  } else {
    paymentMethod = requested === "pix" && !isBrazil ? "card" : requested;
  }

  return {
    provider,
    currency: input.merchantCurrency ?? country.currency,
    priceRegion: country.priceRegion,
    paymentMethod,
  };
}
