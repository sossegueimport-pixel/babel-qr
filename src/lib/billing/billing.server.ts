import { resolvePaymentProvider } from "./provider-resolver";
import { fromDbStatus, mapProviderStatus, toDbStatus } from "./payment-status";
import { efiProvider } from "./providers/efi.server";
import { ProviderApiError } from "./providers/efi-errors";
import { stripeProvider } from "./providers/stripe.server";
import type { PaymentProvider } from "./providers/types";
import { logEvent } from "../logging";
import { openOrder, attachPayment, markOrderPaid, markOrderStatus } from "../core/orders/orders.server";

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

  /**
   * Compra de pacote pré-pago de minutos (passe). Mesmo PaymentService,
   * mesmo provider resolver, mesmo pedido: o provedor é só o meio de
   * pagamento. O navegador envia apenas o código do pacote — preço, minutos
   * e validade são decididos aqui.
   *
   * A carteira serve pessoa e estabelecimento: `merchantId` opcional define
   * se o crédito é da conta pessoal ou do estabelecimento.
   */
  async startPackageCheckout(
    db: AnyClient,
    args: {
      buyer: { id: string; name: string; email?: string | null };
      merchantId?: string | null;
      packageCode: string;
      country: string;
      currency?: string | null;
      returnUrl: string;
      paymentsEnabled?: boolean;
      realPaymentsEnabled?: boolean;
    },
  ) {
    const resolved = resolvePaymentProvider({
      merchantCountry: args.country,
      ...(args.currency ? { merchantCurrency: args.currency } : {}),
      planCode: args.packageCode,
    });

    const { resolveMinutePackage } = await import("../core/packages/packages.server");
    const pkg = await resolveMinutePackage(db, {
      code: args.packageCode,
      priceRegion: resolved.priceRegion,
      currency: resolved.currency,
    });
    if (!pkg) throw new Error("package_not_found");

    const provider = PROVIDERS[resolved.provider]!;

    // Modo controlado: produção só com autorização explícita.
    const { decidePaymentMode } = await import("./payment-mode");
    const mode = decidePaymentMode({
      paymentsEnabled: args.paymentsEnabled ?? false,
      realPaymentsEnabled: args.realPaymentsEnabled ?? false,
      environment: ((await provider.environment?.()) ?? "production") as "production" | "homologation",
    });
    if (!mode.allowed) throw new Error(mode.reason);

    const merchantId = args.merchantId ?? null;

    // Pedido primeiro: é a raiz comercial e já garante idempotência de 30 min.
    const order = await openOrder(db, {
      userId: args.buyer.id,
      merchantId,
      mode: merchantId ? "merchant" : "tourist",
      planId: pkg.id,
      planCode: pkg.code,
      provider: provider.id,
      country: args.country.toUpperCase(),
      currency: pkg.currency,
      amountCents: pkg.amountCents,
      minutes: pkg.minutes,
      validityHours: pkg.validityHours,
      // Pacote pago sempre concede cobertura offline (7/15 dias, core/offline/coverage).
      offlineAllowed: true,
      correlationId: newCorrelationId(),
    });

    // Tentativa aberta do mesmo pedido: devolve a cobrança existente em vez
    // de criar outra no provedor.
    let existing: any = null;
    if (order.payment_id) {
      const { data } = await db
        .from("payments")
        .select("id, status, external_payment_id, checkout_url, pix_payload, pix_qr_code_image")
        .eq("id", order.payment_id)
        .maybeSingle();
      existing = data ?? null;
    }

    logEvent("PAYMENT_ATTEMPT_STARTED", {
      paymentAttemptId: order.correlation_id,
      correlationId: order.correlation_id,
      provider: provider.id,
      environment: provider.environment?.() ?? "production",
      planCode: pkg.code,
      amountCents: pkg.amountCents,
      currency: pkg.currency,
      merchantId,
      chargeId: existing?.external_payment_id ?? null,
      operation: "checkout",
      reused: Boolean(existing?.external_payment_id),
      requestedAt: new Date().toISOString(),
    });

    const result = await provider.createCheckout({
      merchantId: merchantId ?? args.buyer.id,
      merchantName: args.buyer.name,
      merchantEmail: args.buyer.email ?? null,
      planCode: pkg.code,
      planName: pkg.name,
      planKind: "pass",
      currency: pkg.currency,
      amountCents: pkg.amountCents,
      externalPriceId: pkg.externalPriceId,
      correlationId: order.correlation_id,
      returnUrl: args.returnUrl,
      existingExternalId: existing?.external_payment_id ?? null,
      userId: args.buyer.id,
      orderId: order.id,
      billingCountry: args.country.toUpperCase(),
    });

    const dbStatus =
      result.status === "requires_configuration"
        ? toDbStatus("UNAVAILABLE")
        : result.details?.["pixCopiaECola"] || result.checkoutUrl
          ? toDbStatus("PIX_AVAILABLE")
          : toDbStatus("PENDING_PAYMENT");

    const pixFields = {
      pix_payload: result.details?.["pixCopiaECola"] ?? null,
      pix_qr_code_image: result.details?.["pixQrCodeImage"] ?? null,
      pix_expires_at: result.details?.["pixExpiresAt"] ?? null,
    };

    let paymentId: string | null = existing?.id ?? null;
    if (paymentId) {
      await db
        .from("payments")
        .update({
          status: dbStatus,
          external_payment_id: result.externalId,
          checkout_url: result.checkoutUrl,
          ...pixFields,
        })
        .eq("id", paymentId);
    } else {
      const { data: inserted } = await db
        .from("payments")
        .insert({
          merchant_id: merchantId,
          provider: provider.id,
          kind: "one_time",
          currency: pkg.currency,
          amount_cents: pkg.amountCents,
          status: dbStatus,
          external_payment_id: result.externalId,
          checkout_url: result.checkoutUrl,
          correlation_id: order.correlation_id,
          order_id: order.id,
          ...pixFields,
        })
        .select("id")
        .single();
      paymentId = inserted?.id ?? null;
      await attachPayment(db, order.id, paymentId);
    }

    logEvent("PAYMENT_ATTEMPT_RESULT", {
      paymentAttemptId: order.correlation_id,
      correlationId: order.correlation_id,
      provider: provider.id,
      chargeId: result.externalId,
      state: dbStatus,
      respondedAt: new Date().toISOString(),
    });

    return {
      provider: provider.id,
      packageCode: pkg.code,
      packageName: pkg.name,
      minutes: pkg.minutes,
      validityHours: pkg.validityHours,
      currency: pkg.currency,
      amountCents: pkg.amountCents,
      checkoutUrl: result.checkoutUrl,
      pixCode: result.details?.["pixCopiaECola"] ?? null,
      pixQrCodeImage: result.details?.["pixQrCodeImage"] ?? null,
      status: result.status,
      message: result.message ?? null,
      correlationId: order.correlation_id,
      orderId: order.id,
      paymentId,
      chargeId: result.externalId,
      state: fromDbStatus(dbStatus),
    };
  },



  async startCheckout(
    db: AnyClient,
    args: {
      merchant: { id: string; name: string; country: string; currency: string };
      merchantEmail?: string | null;
      planCode: string;
      returnUrl: string;
      actorUserId?: string | null;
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
    const paymentAttemptId = newCorrelationId();

    const { data: planRow } = await db
      .from("plans")
      .select("id")
      .eq("code", plan.code)
      .maybeSingle();

    // ---- Idempotência: reaproveita a tentativa aberta em vez de criar
    // uma nova cobrança no provedor a cada clique do comerciante.
    const reuseWindow = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data: openPayment } = await db
      .from("payments")
      .select("id, subscription_id, external_payment_id, correlation_id, status, amount_cents")
      .eq("merchant_id", args.merchant.id)
      .eq("provider", provider.id)
      .eq("amount_cents", plan.amountCents)
      .in("status", ["created", "pending", "pix_available"])
      .gte("created_at", reuseWindow)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const correlationId = openPayment?.correlation_id ?? paymentAttemptId;
    const requestedAt = new Date().toISOString();

    logEvent("PAYMENT_ATTEMPT_STARTED", {
      paymentAttemptId,
      correlationId,
      provider: provider.id,
      environment: provider.environment?.() ?? "production",
      planCode: plan.code,
      amountCents: plan.amountCents,
      currency: plan.currency,
      merchantId: args.merchant.id,
      chargeId: openPayment?.external_payment_id ?? null,
      operation: "checkout",
      reused: Boolean(openPayment?.external_payment_id),
      requestedAt,
    });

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
        existingExternalId: openPayment?.external_payment_id ?? null,
      });
    } catch (error) {
      const payload = error instanceof ProviderApiError ? error.payload : null;
      logEvent("BILLING_ERROR", {
        paymentAttemptId,
        correlationId,
        service: provider.id,
        environment: provider.environment?.() ?? "production",
        operation: payload?.operation ?? "checkout",
        httpStatus: payload?.httpStatus ?? 0,
        code: payload?.code ?? "unknown",
        title: payload?.title ?? "",
        detail:
          payload?.detail ?? String(error instanceof Error ? error.message : "").slice(0, 200),
        chargeId: payload?.chargeId ?? openPayment?.external_payment_id ?? null,
        respondedAt: new Date().toISOString(),
      });

      // Mantém a cobrança já criada vinculada à tentativa (sem duplicar).
      if (openPayment?.id) {
        await db.from("payments").update({ status: "pending" }).eq("id", openPayment.id);
      } else if (payload?.chargeId) {
        await db.from("payments").insert({
          merchant_id: args.merchant.id,
          provider: provider.id,
          kind: plan.kind === "pass" ? "one_time" : "subscription",
          currency: plan.currency,
          amount_cents: plan.amountCents,
          status: "pending",
          external_payment_id: payload.chargeId,
          correlation_id: correlationId,
        });
      }
      throw error;
    }

    const dbStatus =
      result.status === "requires_configuration"
        ? toDbStatus("UNAVAILABLE")
        : result.details?.["pixCopiaECola"] || result.checkoutUrl
          ? toDbStatus("PIX_AVAILABLE")
          : toDbStatus("PENDING_PAYMENT");

    let subscriptionId = openPayment?.subscription_id ?? null;
    let paymentId = openPayment?.id ?? null;

    // Dados do Pix vêm sempre do provedor; o frontend apenas exibe o que
    // ficou persistido aqui.
    const pixFields = {
      pix_payload: result.details?.["pixCopiaECola"] ?? null,
      pix_qr_code_image: result.details?.["pixQrCodeImage"] ?? null,
      pix_expires_at: result.details?.["pixExpiresAt"] ?? null,
    };

    if (!paymentId) {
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
      subscriptionId = subscription?.id ?? null;

      const { data: inserted } = await db
        .from("payments")
        .insert({
          merchant_id: args.merchant.id,
          subscription_id: subscriptionId,
          provider: provider.id,
          kind: plan.kind === "pass" ? "one_time" : "subscription",
          currency: plan.currency,
          amount_cents: plan.amountCents,
          status: dbStatus,
          external_payment_id: result.externalId,
          checkout_url: result.checkoutUrl,
          correlation_id: correlationId,
          ...pixFields,
        })
        .select("id")
        .single();
      paymentId = inserted?.id ?? null;
    } else {
      await db
        .from("payments")
        .update({
          status: dbStatus,
          external_payment_id: result.externalId,
          checkout_url: result.checkoutUrl,
          ...pixFields,
        })
        .eq("id", paymentId);
    }

    // Pedido é a raiz comercial: o crédito de minutos nasce dele, nunca do
    // clique do usuário. Idempotente na mesma janela de tentativa.
    let orderId: string | null = null;
    if (args.actorUserId) {
      const order = await openOrder(db, {
        userId: args.actorUserId,
        merchantId: args.merchant.id,
        mode: "merchant",
        planId: planRow?.id ?? null,
        planCode: plan.code,
        provider: provider.id,
        country: args.merchant.country,
        currency: plan.currency,
        amountCents: plan.amountCents,
        minutes: plan.kind === "pass" ? plan.dailyMinutes : plan.monthlyMinutes,
        validityHours: plan.durationHours ?? 30 * 24,
        offlineAllowed: true,
        correlationId,
      });
      orderId = order.id;
      await attachPayment(db, order.id, paymentId);
    }

    logEvent("PAYMENT_ATTEMPT_RESULT", {
      paymentAttemptId,
      correlationId,
      provider: provider.id,
      chargeId: result.externalId,
      state: dbStatus,
      respondedAt: new Date().toISOString(),
    });

    return {
      provider: provider.id,
      currency: plan.currency,
      amountCents: plan.amountCents,
      checkoutUrl: result.checkoutUrl,
      pixCode: result.details?.["pixCopiaECola"] ?? null,
      pixQrCodeImage: result.details?.["pixQrCodeImage"] ?? null,
      status: result.status,
      message: result.message ?? null,
      correlationId,
      paymentAttemptId,
      paymentId,
      orderId,
      chargeId: result.externalId,
      state: fromDbStatus(dbStatus),
    };
  },

  /**
   * Reconciliação: consulta o provedor e confirma o pagamento apenas quando
   * ele diz PAID. Nunca libera entitlement por clique do usuário.
   */
  async refreshPaymentState(db: AnyClient, args: { paymentId: string }) {
    const { data: payment } = await db
      .from("payments")
      .select("id, provider, status, external_payment_id, correlation_id")
      .eq("id", args.paymentId)
      .maybeSingle();
    if (!payment) return { state: "PENDING_PAYMENT" as const };

    const current = fromDbStatus(payment.status);
    if (current === "PAID" || !payment.external_payment_id) return { state: current };

    const provider = PROVIDERS[payment.provider as string];
    if (!provider?.fetchStatus) return { state: current };

    const raw = await provider.fetchStatus(payment.external_payment_id).catch(() => null);
    const next = mapProviderStatus(provider.id, raw);

    logEvent("PAYMENT_STATUS_CHECKED", {
      correlationId: payment.correlation_id ?? "",
      provider: provider.id,
      chargeId: payment.external_payment_id,
      providerStatus: raw ?? "unknown",
      state: next,
    });

    if (next === "PAID") {
      await BillingService.confirmPayment(db, {
        provider: provider.id,
        externalId: payment.external_payment_id,
        correlationId: payment.correlation_id ?? newCorrelationId(),
      });
      return { state: "PAID" as const };
    }
    if (next !== current) {
      await db
        .from("payments")
        .update({ status: toDbStatus(next) })
        .eq("id", payment.id);
    }
    return { state: next };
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

    // Único ponto onde minutos entram na carteira.
    await markOrderPaid(db, { paymentId: payment.id, correlationId: args.correlationId });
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
    const { data: payment } = await db
      .from("payments")
      .select("id")
      .eq("provider", args.provider)
      .eq("external_payment_id", args.externalId)
      .maybeSingle();
    await db
      .from("payments")
      .update({ status: args.status })
      .eq("provider", args.provider)
      .eq("external_payment_id", args.externalId);
    await markOrderStatus(db, {
      paymentId: payment?.id ?? null,
      status: args.status === "cancelled" ? "CANCELLED" : "FAILED",
    });
    await db.from("audit_logs").insert({
      action: "PAYMENT_FAILED",
      correlation_id: args.correlationId,
      metadata: { provider: args.provider, status: args.status },
    });
  },

  async providerStatus() {
    return {
      efi: await efiProvider.isConfigured(),
      stripe: await stripeProvider.isConfigured(),
    };
  },
};
