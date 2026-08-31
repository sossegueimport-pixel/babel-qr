import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Fronteira HTTP do módulo Offline. A regra vive no CORE
 * (core/offline/eligibility.ts); aqui só resolvemos a fonte do direito a
 * partir do billing real: assinatura ativa ou passe pago não expirado.
 */
export const getOfflineStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { evaluateOfflineEligibility, offlineBlockMessage, type OfflineSource } = await import(
      "./core/offline/eligibility"
    ).then((m) => ({ ...m, type: undefined as never }));

    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id, billing_status")
      .eq("owner_user_id", context.userId)
      .maybeSingle();

    const blocked = (reason: Parameters<typeof offlineBlockMessage>[0]) => ({
      eligible: false as const,
      reason,
      message: offlineBlockMessage(reason),
      validUntil: null as string | null,
      source: null as string | null,
    });

    if (!merchant) return blocked("not_paid");

    const { data: subscription } = await context.supabase
      .from("merchant_subscriptions")
      .select("status, current_period_start, current_period_end, plan_id")
      .eq("merchant_id", merchant.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data: pass } = await context.supabase
      .from("payments")
      .select("kind, status, paid_at, created_at")
      .eq("merchant_id", merchant.id)
      .eq("status", "paid")
      .order("paid_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let source: import("./core/offline/eligibility").OfflineSource | null = null;

    if (subscription && subscription.status === "active") {
      source = {
        kind: "subscription",
        paid: true,
        startsAt: subscription.current_period_start ?? new Date(0).toISOString(),
        endsAt: subscription.current_period_end,
        status: "active",
      };
    } else if (pass?.paid_at) {
      const { data: plan } = await context.supabase
        .from("plans")
        .select("code, kind, duration_hours")
        .eq("kind", "pass")
        .order("duration_hours", { ascending: true })
        .limit(1)
        .maybeSingle();
      const hours = plan?.duration_hours ?? 24;
      const startsAt = new Date(pass.paid_at);
      source = {
        kind: hours <= 24 ? "daily_pass" : hours <= 72 ? "multi_day_pass" : "weekly_pass",
        paid: true,
        startsAt: startsAt.toISOString(),
        endsAt: new Date(startsAt.getTime() + hours * 3600_000).toISOString(),
        status: "active",
      };
    }

    if (!source) return blocked("not_paid");

    const decision = evaluateOfflineEligibility(source);
    if (!decision.eligible) return blocked(decision.reason);

    return {
      eligible: true as const,
      reason: null,
      message: null,
      validUntil: decision.validUntil,
      source: decision.source as string,
    };
  });
