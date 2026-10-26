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
    const { evaluateOfflineEligibility, offlineBlockMessage } = await import(
      "./core/offline/eligibility"
    );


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

    // Fonte única do direito comercial (core/entitlement.server).
    const { resolveBillingSource } = await import("./core/entitlement.server");
    const source = await resolveBillingSource(context.supabase, merchant.id);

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

/** Dias restantes de cobertura offline de emergência (pacotes + indicações). */
export const getOfflineCoverage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { readOfflineCoverage } = await import("./core/offline/coverage.server");
    return readOfflineCoverage(context.supabase, context.userId);
  });

/** Saldo de diárias de uso offline (desconta só dias com conversa iniciada). */
export const getOfflineUsageDays = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { readUsageDays } = await import("./core/offline/coverage.server");
    return readUsageDays(context.supabase, context.userId);
  });

/** Sincroniza dias em que o usuário iniciou conversa offline (fila local). */
export const syncOfflineUsageDays = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { dates: string[] }) => {
    const dates = Array.isArray(d?.dates) ? d.dates : [];
    const ok = dates.filter((x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x)).slice(0, 60);
    return { dates: [...new Set(ok)] };
  })
  .handler(async ({ data, context }) => {
    const { recordUsageDays } = await import("./core/offline/coverage.server");
    return recordUsageDays(context.supabase, context.userId, data.dates);
  });
