/**
 * Status operacional da Stripe para o painel administrativo.
 * Módulo server-only: nenhum segredo (nem fragmento) sai daqui.
 */
export interface StripeConfigStatus {
  apiKey: "CONFIGURED" | "NOT CONFIGURED";
  webhook: "CONFIGURED" | "NOT CONFIGURED";
  paymentMethods: "CONFIGURED" | "NOT CONFIGURED";
  paymentMethodConfigurationId: string | null;
  environment: "production" | "homologation";
  webhookUrl: string;
  events: string[];
}

export function getStripeConfigStatus(): StripeConfigStatus {
  const secret =
    process.env["STRIPE_LIVE_API_KEY"] ??
    process.env["STRIPE_SECRET_KEY"] ??
    process.env["STRIPE_TEST_API_KEY"] ??
    process.env["Stripe_Chave_secreta"] ??
    "";
  const webhookSecret = process.env["STRIPE_WEBHOOK_SECRET"] ?? "";
  const pmc = process.env["STRIPE_PAYMENT_METHOD_CONFIGURATION_ID"] ?? "";
  const appUrl = process.env["APP_PUBLIC_URL"] ?? "https://touristtalk.com.br";

  return {
    apiKey: secret ? "CONFIGURED" : "NOT CONFIGURED",
    webhook: webhookSecret ? "CONFIGURED" : "NOT CONFIGURED",
    paymentMethods: pmc.startsWith("pmc_") ? "CONFIGURED" : "NOT CONFIGURED",
    paymentMethodConfigurationId: pmc.startsWith("pmc_") ? pmc : null,
    environment: /^(sk|rk)_test_/.test(secret) ? "homologation" : "production",
    webhookUrl: `${appUrl}/api/public/webhooks/stripe`,
    events: ["checkout.session.completed", "checkout.session.async_payment_succeeded"],
  };
}
