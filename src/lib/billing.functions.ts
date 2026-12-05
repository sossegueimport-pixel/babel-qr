import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listPlansForCountry = createServerFn({ method: "GET" })
  .inputValidator((data: { country?: string }) => ({
    country: String(data?.country ?? "BR")
      .toUpperCase()
      .slice(0, 2),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { BillingService } = await import("./billing/billing.server");
    const { getCountry } = await import("./billing/countries");
    const country = getCountry(data.country);
    const plans = await BillingService.listPlans(
      supabaseAdmin,
      country.priceRegion,
      country.currency,
    );
    return { country: country.code, currency: country.currency, plans };
  });

export const getMyBilling = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id, name, country, currency, billing_status")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (!merchant) return null;

    const { data: subscription } = await context.supabase
      .from("merchant_subscriptions")
      .select("id, plan_id, provider, currency, amount_cents, status, current_period_end")
      .eq("merchant_id", merchant.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data: payments } = await context.supabase
      .from("payments")
      .select("id, provider, currency, amount_cents, status, created_at, paid_at")
      .eq("merchant_id", merchant.id)
      .order("created_at", { ascending: false })
      .limit(10);

    let planName: string | null = null;
    if (subscription?.plan_id) {
      const { data: plan } = await context.supabase
        .from("plans")
        .select("name, monthly_minutes")
        .eq("id", subscription.plan_id)
        .maybeSingle();
      planName = plan?.name ?? null;
    }

    return {
      merchant,
      subscription: subscription ? { ...subscription, planName } : null,
      payments: payments ?? [],
    };
  });

export const startPlanCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { planCode: string; returnUrl: string }) => {
    const planCode = String(data?.planCode ?? "").slice(0, 40);
    if (!planCode) throw new Error("Plano inválido.");
    let returnUrl = String(data?.returnUrl ?? "");
    if (!/^https?:\/\//.test(returnUrl)) returnUrl = "";
    return { planCode, returnUrl };
  })
  .handler(async ({ data, context }) => {
    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id, name, country, currency")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (!merchant) throw new Error("Crie seu ponto de tradução antes de assinar um plano.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { BillingService } = await import("./billing/billing.server");
    const { ProviderApiError } = await import("./billing/providers/efi-errors");

    try {
      const result = await BillingService.startCheckout(supabaseAdmin, {
        merchant,
        merchantEmail: (context.claims as { email?: string } | null)?.email ?? null,
        planCode: data.planCode,
        returnUrl: (await safeReturnUrl(data.returnUrl)) || "https://touristtalk.com.br/painel",
        actorUserId: context.userId,
      });
      return { success: true as const, ...result };
    } catch (error) {
      // Resposta normalizada: nunca "[object Object]", nunca credenciais.
      if (error instanceof ProviderApiError) {
        const p = error.payload;
        return {
          success: false as const,
          provider: p.provider,
          httpStatus: p.httpStatus,
          code: p.code,
          title: p.title,
          detail: p.detail,
          correlationId: p.providerCorrelationId ?? "",
          operation: p.operation,
          chargeId: p.chargeId,
          userMessage:
            p.operation === "authorize"
              ? "Não foi possível autenticar com o provedor de pagamento. Tente novamente em instantes."
              : p.operation === "pix_generation"
                ? "A cobrança foi criada, mas o Pix ainda não pôde ser gerado. Tente novamente em instantes."
                : "Não foi possível iniciar o pagamento agora. Tente novamente.",
        };
      }
      const reason = error instanceof Error ? error.message : "";
      const userMessage =
        reason === "plan_not_found"
          ? "Este plano não possui preço disponível para o país e a moeda do estabelecimento."
          : reason.startsWith("stripe_error")
            ? "A Stripe não conseguiu abrir o checkout. Verifique a configuração da conta internacional."
            : "Não foi possível iniciar o pagamento agora. Tente novamente.";
      return {
        success: false as const,
        provider: "internal",
        httpStatus: 0,
        code: reason.split(":")[0] || "internal_error",
        title: "Falha interna no checkout",
        detail: reason.slice(0, 240),
        correlationId: "",
        operation: "checkout",
        chargeId: null,
        userMessage,
      };
    }
  });

/** Polling do estado do pagamento — confirma somente pelo provedor. */
export const getPaymentState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { paymentId: string }) => ({
    paymentId: String(data?.paymentId ?? "").slice(0, 64),
  }))
  .handler(async ({ data, context }) => {
    if (!data.paymentId) return { state: "PENDING_PAYMENT" as const };
    // RLS garante que o pagamento pertence ao comerciante do usuário.
    const { data: owned } = await context.supabase
      .from("payments")
      .select("id")
      .eq("id", data.paymentId)
      .maybeSingle();
    if (!owned) return { state: "PENDING_PAYMENT" as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { BillingService } = await import("./billing/billing.server");
    return BillingService.refreshPaymentState(supabaseAdmin, { paymentId: data.paymentId });
  });

/**
 * Vitrine pública dos pacotes de minutos. Preço e minutos sempre vêm do
 * servidor; o navegador nunca envia valores.
 */
export const listMinutePackagesForCountry = createServerFn({ method: "GET" })
  .inputValidator((data: { country?: string }) => ({
    country: String(data?.country ?? "BR")
      .toUpperCase()
      .slice(0, 2),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { listMinutePackages } = await import("./core/packages/packages.server");
    const { getCountry } = await import("./billing/countries");
    const country = getCountry(data.country);
    const packages = await listMinutePackages(
      supabaseAdmin,
      country.priceRegion,
      country.currency,
    );
    return { country: country.code, currency: country.currency, packages };
  });

/**
 * Compra de pacote: o cliente manda só o código. Sem PAYMENTS_ENABLED
 * nenhuma cobrança é aberta no provedor.
 */
export const startPackagePurchase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { packageCode: string; scope?: "personal" | "merchant"; returnUrl?: string }) => {
    const packageCode = String(data?.packageCode ?? "").slice(0, 40);
    if (!packageCode) throw new Error("Pacote inválido.");
    const scope = data?.scope === "merchant" ? ("merchant" as const) : ("personal" as const);
    let returnUrl = String(data?.returnUrl ?? "");
    if (!/^https?:\/\//.test(returnUrl)) returnUrl = "";
    return { packageCode, scope, returnUrl };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { readFeatureFlags } = await import("./core/flags.server");
    const flags = await readFeatureFlags(supabaseAdmin);
    if (!flags.PAYMENTS_ENABLED) {
      return {
        success: false as const,
        code: "payments_disabled",
        userMessage: "A compra de minutos ainda não está liberada.",
      };
    }

    // Conta pessoal por padrão; o estabelecimento só entra quando o usuário
    // é dono dele (ownership resolvido no servidor, nunca enviado pelo cliente).
    let merchantId: string | null = null;
    let country = "BR";
    let currency: string | null = null;
    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id, country, currency")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (merchant) {
      country = merchant.country as string;
      currency = (merchant.currency as string) ?? null;
      if (data.scope === "merchant") merchantId = merchant.id as string;
    }

    const claims = context.claims as { email?: string } | null;
    const { BillingService } = await import("./billing/billing.server");
    const { ProviderApiError } = await import("./billing/providers/efi-errors");

    try {
      const result = await BillingService.startPackageCheckout(supabaseAdmin, {
        buyer: {
          id: context.userId,
          name: claims?.email?.split("@")[0] ?? "TouristTalk",
          email: claims?.email ?? null,
        },
        merchantId,
        packageCode: data.packageCode,
        country,
        currency,
        returnUrl: (await safeReturnUrl(data.returnUrl)) || "https://touristtalk.com.br/app",
        paymentsEnabled: flags.PAYMENTS_ENABLED,
        realPaymentsEnabled: flags.REAL_PAYMENTS_ENABLED,
      });
      return { success: true as const, ...result };
    } catch (error) {
      if (error instanceof ProviderApiError) {
        return {
          success: false as const,
          code: error.payload.code,
          userMessage: "Não foi possível iniciar o pagamento agora. Tente novamente.",
        };
      }
      const reason = error instanceof Error ? error.message : "";
      console.error(
        JSON.stringify({ event: "BILLING_ERROR", reason: reason.slice(0, 200), operation: "package_checkout" }),
      );
      return {
        success: false as const,
        code: reason.split(":")[0] || "internal_error",
        userMessage:
          reason === "package_not_found"
            ? "Este pacote não está disponível para o seu país."
            : "Não foi possível iniciar o pagamento agora. Tente novamente.",
      };
    }
  });

/** Atividade da carteira única da conta (somente leitura; não altera saldo). */
export const getMyCreditActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: orders }, { data: usage }] = await Promise.all([
      context.supabase
        .from("orders")
        .select("id, plan_code, minutes, amount_cents, currency, status, created_at, paid_at")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(5),
      context.supabase
        .from("credit_transactions")
        .select("id, seconds, type, created_at")
        .eq("user_id", context.userId)
        .eq("type", "USAGE")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
    return { purchases: orders ?? [], usage: usage ?? [] };
  });

/** Retorno do checkout só para o próprio site (domínio oficial ou o host desta requisição). */
async function safeReturnUrl(raw: string): Promise<string> {
  if (!raw) return "";
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "";
  }
  if (url.protocol !== "https:" && url.hostname !== "localhost") return "";
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  const host = (getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "").toLowerCase();
  const allowed = new Set(["touristtalk.com.br", "www.touristtalk.com.br", host].filter(Boolean));
  return allowed.has(url.host.toLowerCase()) ? url.toString() : "";
}
