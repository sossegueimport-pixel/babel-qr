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

    try {
      return await BillingService.startCheckout(supabaseAdmin, {
        merchant,
        merchantEmail: (context.claims as { email?: string } | null)?.email ?? null,
        planCode: data.planCode,
        returnUrl: data.returnUrl || "https://talkglobal.app/painel",
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      if (reason.startsWith("efi_auth_failed")) {
        throw new Error(
          "A Efí recusou a autenticação. Verifique as credenciais e o ambiente da integração.",
        );
      }
      if (reason.startsWith("efi_charge_failed") || reason.startsWith("efi_pix_failed")) {
        const detail = reason.split(":").slice(1).join(" ").trim();
        throw new Error(
          `A Efí não conseguiu gerar o Pix${detail ? ` (${detail})` : ""}. Verifique se a chave Pix da conta está ativa.`,
        );
      }

      if (reason.startsWith("stripe_error")) {
        throw new Error(
          "A Stripe não conseguiu abrir o checkout. Verifique a configuração da conta internacional.",
        );
      }
      if (reason === "plan_not_found") {
        throw new Error(
          "Este plano não possui preço disponível para o país e a moeda do estabelecimento.",
        );
      }
      throw new Error("Não foi possível iniciar o pagamento agora. Tente novamente.");
    }
  });
