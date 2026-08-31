import { resolvePaymentProvider } from "./provider-resolver";
import { efiProvider } from "./providers/efi.server";
import { stripeProvider } from "./providers/stripe.server";
import type { PaymentProvider } from "./providers/types";
import { logEvent } from "../logging";

type AnyClient = { from: (t: string) => any };

const PROVIDERS: Record<string, PaymentProvider> = {
  efi: efiProvider,
  stripe: stripeProvider,
};

export function newCorrelationId() {
  return crypto.randomUUID();
}

export interface PlanOffer {
  id: string;
  code: string;
  name: string;
  kind: "monthly" | "pass";
  durationHours: number | null;
  monthlyMinutes: number;
  dailyMinutes: number;
  maxSessionMinutes: number;
  maxConcurrentSessions: number;
  currency: string;
  amountCents: number;
  provider: string;
  externalPriceId: string | null;
}

/**
 * BillingService — único módulo que conversa com provedores de pagamento.
 * O resto da aplicação (rotas, componentes, server fns) fala apenas com ele.
 */
export const BillingService = {
  async listPlans(db: AnyClient, priceRegion: string, currency: string): Promise<PlanOffer[]> {
    const { data: plans } = await db
      .from("plans")
      .select(
        "id, code, name, kind, duration_hours, monthly_minutes, daily_minutes, max_session_minutes, max_concurrent_sessions, sort_order",
      )
      .eq("active", true)
      .order("sort_order");

    const { data: prices } = await db
      .from("plan_prices")
      .select("plan_id, country, currency, amount_cents, provider, stripe_price_id")
      .eq("active", true)
      .eq("country", priceRegion);

    return (plans ?? []).map((p: any) => {
      const price =
        (prices ?? []).find((pr: any) => pr.plan_id === p.id && pr.currency === currency) ??
        (prices ?? []).find((pr: any) => pr.plan_id === p.id);
      return {
        id: p.id as string,
        code: p.code as string,
        name: p.name as string,
        kind: (p.kind as "monthly" | "pass") ?? "monthly",
        durationHours: (p.duration_hours as number | null) ?? null,
        monthlyMinutes: p.monthly_minutes as number,
        dailyMinutes: p.daily_minutes as number,
        maxSessionMinutes: p.max_session_minutes as number,
        maxConcurrentSessions: p.max_concurrent_sessions as number,
        currency: (price?.currency as string) ?? currency,
        amountCents: (price?.amount_cents as number) ?? 0,
        provider: (price?.provider as string) ?? "stripe",
        externalPriceId: (price?.stripe_price_id as string) || null,
      };
    });
  },

  async startCheckout(
    db: AnyClient,
    args: {
      merchant: { id: string; name: string; country: string; currency: string };
      merchantEmail?: string | null;
      planCode: string;
      returnUrl: string;
    },
  ) {
    const resolved = resolvePaymentProvider({
      merchantCountry: args.merchant.country,
      merchantCurrency: args.merchant.currency,
      planCode: args.planCode,
    });

    const plans = await BillingService.listPlans(db, resolved.priceRegion, resolved.currency);
    const plan = plans.find((p) => p.code === args.planCode);
    if (!plan) throw new Error("plan_not_found");

    const provider = PROVIDERS[resolved.provider]!;
    const correlationId = newCorrelationId();

    let result;
    try {
      result = await provider.createCheckout({
        merchantId: args.merchant.id,
        merchantName: args.merchant.name,
        merchantEmail: args.merchantEmail ?? null,
        planCode: plan.code,
        planName: plan.name,
        planKind: plan.kind,
        currency: plan.currency,
        amountCents: plan.amountCents,
        externalPriceId: plan.externalPriceId,
        correlationId,
        returnUrl: args.returnUrl,
      });
    } catch (error) {
      logEvent("BILLING_ERROR", {
        correlationId,
        service: provider.id,
        reason: String(error).slice(0, 120),
      });
      throw error;
    }

    const { data: planRow } = await db
      .from("plans")
      .select("id")
      .eq("code", plan.code)
      .maybeSingle();

    const { data: subscription } = await db
      .from("merchant_subscriptions")
      .insert({
        merchant_id: args.merchant.id,
        plan_id: planRow?.id,
        provider: provider.id,
        currency: plan.currency,
        amount_cents: plan.amountCents,
        status: result.status === "requires_configuration" ? "unavailable" : "pending",
      })
      .select("id")
      .single();

    await db.from("payments").insert({
      merchant_id: args.merchant.id,
      subscription_id: subscription?.id ?? null,
      provider: provider.id,
      kind: plan.kind === "pass" ? "one_time" : "subscription",
      currency: plan.currency,
      amount_cents: plan.amountCents,
      status: result.status === "requires_configuration" ? "unavailable" : "pending",
      external_payment_id: result.externalId,
      checkout_url: result.checkoutUrl,
      correlation_id: correlationId,
    });

    return {
      provider: provider.id,
      currency: plan.currency,
      amountCents: plan.amountCents,
      checkoutUrl: result.checkoutUrl,
      pixCode: result.details?.["pixCopiaECola"] ?? null,
      status: result.status,
      message: result.message ?? null,
      correlationId,
    };
  },

  /**
   * Única fonte de verdade para confirmação: chamada apenas pelos webhooks,
   * depois de assinatura validada e idempotência garantida.
   */
  async confirmPayment(
    db: AnyClient,
    args: {
      provider: string;
      externalId: string | null;
      merchantId?: string | null;
      correlationId: string;
    },
  ) {
    let query = db
      .from("payments")
      .select("id, merchant_id, subscription_id")
      .eq("provider", args.provider);
    query = args.externalId
      ? query.eq("external_payment_id", args.externalId)
      : query.eq("correlation_id", args.correlationId);
    const { data: payment } = await query.maybeSingle();
    if (!payment) return { updated: false };

    const now = new Date();
    // Passe diário expira pela duração do plano; assinatura mensal por 30 dias.
    let durationHours = 30 * 24;
    if (payment.subscription_id) {
      const { data: sub } = await db
        .from("merchant_subscriptions")
        .select("plan_id")
        .eq("id", payment.subscription_id)
        .maybeSingle();
      if (sub?.plan_id) {
        const { data: planRow } = await db
          .from("plans")
          .select("kind, duration_hours")
          .eq("id", sub.plan_id)
          .maybeSingle();
        if (planRow?.kind === "pass" && planRow?.duration_hours) {
          durationHours = planRow.duration_hours as number;
        }
      }
    }
    const periodEnd = new Date(now.getTime() + durationHours * 60 * 60 * 1000);

    await db
      .from("payments")
      .update({ status: "paid", paid_at: now.toISOString() })
      .eq("id", payment.id);

    if (payment.subscription_id) {
      await db
        .from("merchant_subscriptions")
        .update({
          status: "active",
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
        })
        .eq("id", payment.subscription_id);
    }

    await db.from("merchants").update({ billing_status: "active" }).eq("id", payment.merchant_id);
    await db.from("audit_logs").insert({
      merchant_id: payment.merchant_id,
      action: "PAYMENT_CONFIRMED",
      correlation_id: args.correlationId,
      metadata: { provider: args.provider },
    });

    return { updated: true };
  },

  async markFailure(
    db: AnyClient,
    args: { provider: string; externalId: string | null; correlationId: string; status: string },
  ) {
    if (!args.externalId) return;
    await db
      .from("payments")
      .update({ status: args.status })
      .eq("provider", args.provider)
      .eq("external_payment_id", args.externalId);
    await db.from("audit_logs").insert({
      action: "PAYMENT_FAILED",
      correlation_id: args.correlationId,
      metadata: { provider: args.provider, status: args.status },
    });
  },

  providerStatus() {
    return {
      efi: efiProvider.isConfigured(),
      stripe: stripeProvider.isConfigured(),
    };
  },
};
