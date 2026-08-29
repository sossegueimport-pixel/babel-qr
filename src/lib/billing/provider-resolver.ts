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
 * Único ponto da aplicação que decide o provedor de pagamento.
 * Nenhum outro módulo (e nenhum componente) deve olhar para o país
 * para escolher entre Efí e Stripe.
 */
export function resolvePaymentProvider(input: ResolverInput): ResolvedProvider {
  const country = getCountry(input.billingCountry ?? input.merchantCountry);
  const isBrazil = country.code === "BR";
  const provider: PaymentProviderId = isBrazil ? "efi" : "stripe";
  const requested = input.paymentMethod ?? "auto";
  const paymentMethod: "pix" | "card" =
    requested === "auto" ? (isBrazil ? "pix" : "card") : requested;

  return {
    provider,
    currency: input.merchantCurrency ?? country.currency,
    priceRegion: country.priceRegion,
    paymentMethod: provider === "efi" ? "pix" : paymentMethod === "pix" ? "card" : paymentMethod,
  };
}
