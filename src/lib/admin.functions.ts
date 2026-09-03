import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Acesso restrito.");
}

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { reapSessions } = await import("./sessions.server");
    await reapSessions(supabaseAdmin);

    const [{ count: merchants }, { count: sessions }, { count: active }, { count: errors }] =
      await Promise.all([
        supabaseAdmin.from("merchants").select("id", { count: "exact", head: true }),
        supabaseAdmin.from("translation_sessions").select("id", { count: "exact", head: true }),
        supabaseAdmin
          .from("translation_sessions")
          .select("id", { count: "exact", head: true })
          .eq("status", "active"),
        supabaseAdmin
          .from("translation_sessions")
          .select("id", { count: "exact", head: true })
          .eq("status", "error"),
      ]);

    const { data: usage } = await supabaseAdmin.from("usage_daily").select("duration_seconds");
    const totalSeconds = (usage ?? []).reduce((a, r) => a + r.duration_seconds, 0);

    const { data: settings } = await supabaseAdmin
      .from("admin_settings")
      .select("value")
      .eq("key", "cost_estimates")
      .maybeSingle();
    const costs = (settings?.value ?? {}) as Record<string, number>;
    const azurePerMin = costs["azure_cost_per_minute_usd"] ?? 0.06;
    const stripePercent = costs["stripe_fee_percent"] ?? 2.9;
    const efiPercent = costs["efi_fee_percent"] ?? 1.0;

    const { data: paid } = await supabaseAdmin
      .from("payments")
      .select("provider, currency, amount_cents, status")
      .eq("status", "paid");

    const revenueByCurrency: Record<string, number> = {};
    let feesUsdApprox = 0;
    for (const p of paid ?? []) {
      revenueByCurrency[p.currency] = (revenueByCurrency[p.currency] ?? 0) + p.amount_cents;
      const percent = p.provider === "efi" ? efiPercent : stripePercent;
      feesUsdApprox += (p.amount_cents / 100) * (percent / 100);
    }

    const { data: countries } = await supabaseAdmin.from("merchants").select("country");
    const byCountry: Record<string, number> = {};
    for (const m of countries ?? []) byCountry[m.country] = (byCountry[m.country] ?? 0) + 1;

    const { data: audit } = await supabaseAdmin
      .from("audit_logs")
      .select("id, action, merchant_id, created_at")
      .order("created_at", { ascending: false })
      .limit(20);

    const { BillingService } = await import("./billing/billing.server");
    const azureCostUsd = Number(((totalSeconds / 60) * azurePerMin).toFixed(2));

    return {
      merchants: merchants ?? 0,
      sessions: sessions ?? 0,
      activeSessions: active ?? 0,
      errors: errors ?? 0,
      totalMinutes: Math.round(totalSeconds / 60),
      // Estimativa apenas indicativa; o custo real do Azure é cobrado
      // separadamente por áudio de entrada, texto e áudio de saída.
      estimatedCostUsd: azureCostUsd,
      revenueByCurrency,
      estimatedFeesUsd: Number(feesUsdApprox.toFixed(2)),
      merchantsByCountry: byCountry,
      providers: await BillingService.providerStatus(),
      auditLog: audit ?? [],
    };
  });

export const isAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    return { admin: Boolean(data) };
  });

export const endAllSessions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { closeSession } = await import("./sessions.server");
    const { data: actives } = await supabaseAdmin
      .from("translation_sessions")
      .select("id")
      .eq("status", "active");
    for (const s of actives ?? []) await closeSession(supabaseAdmin, s.id, "ended");
    return { ended: (actives ?? []).length };
  });

export const getDemoSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getDemoLimits } = await import("./demo.server");
    return getDemoLimits(supabaseAdmin);
  });

export const updateDemoSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: {
      enabled: boolean;
      maxSessionMinutes: number;
      maxSessionsPerDevice: number;
      maxSessionsPerIp: number;
      maxMinutesPerDay: number;
      maxConcurrentSessions: number;
    }) => {
      const num = (v: unknown, max: number) => {
        const n = Math.floor(Number(v));
        if (!Number.isFinite(n) || n <= 0 || n > max)
          throw new Error("Valor inválido para o limite.");
        return n;
      };
      return {
        enabled: Boolean(data?.enabled),
        maxSessionMinutes: num(data?.maxSessionMinutes, 30),
        maxSessionsPerDevice: num(data?.maxSessionsPerDevice, 50),
        maxSessionsPerIp: num(data?.maxSessionsPerIp, 100),
        maxMinutesPerDay: num(data?.maxMinutesPerDay, 600),
        maxConcurrentSessions: num(data?.maxConcurrentSessions, 100),
      };
    },
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { demoLimitsToJson } = await import("./demo.server");
    await supabaseAdmin
      .from("admin_settings")
      .upsert({
        key: "demo_limits",
        value: demoLimitsToJson(data),
        updated_at: new Date().toISOString(),
      });
    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: context.userId,
      action: "demo_limits_updated",
      metadata: demoLimitsToJson(data),
    });
    return data;
  });

export const getEfiSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { getEfiConfigStatus } = await import("./billing/providers/efi-credentials.server");
    return getEfiConfigStatus();
  });

export const updateEfiSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: {
      environment: string;
      productionClientId?: string;
      productionClientSecret?: string;
      productionCertificate?: string;
      homologationClientId?: string;
      homologationClientSecret?: string;
      homologationCertificate?: string;

      pixKey?: string;
      webhookHmacSecret?: string;
      appUrl?: string;
      enforceIpAllowlist?: boolean;
    }) => {
      const text = (v: unknown, max = 400) => {
        const s = typeof v === "string" ? v.trim() : "";
        if (!s) return null;
        if (s.length > max) throw new Error("Valor muito longo.");
        return s;
      };
      const environment = data?.environment === "homologation" ? "homologation" : "production";
      const appUrl = text(data?.appUrl, 200);
      if (appUrl && !/^https:\/\/[^\s]+$/.test(appUrl)) {
        throw new Error("A URL da aplicação deve começar com https://");
      }
      const hmac = text(data?.webhookHmacSecret, 200);
      if (hmac && hmac.length < 16) {
        throw new Error("O segredo do webhook deve ter ao menos 16 caracteres.");
      }
      return {
        environment: environment as "production" | "homologation",
        productionClientId: text(data?.productionClientId),
        productionClientSecret: text(data?.productionClientSecret),
        productionCertificate: text(data?.productionCertificate, 20000),
        homologationClientId: text(data?.homologationClientId),
        homologationClientSecret: text(data?.homologationClientSecret),
        homologationCertificate: text(data?.homologationCertificate, 20000),
        pixKey: text(data?.pixKey, 200),
        webhookHmacSecret: hmac,
        appUrl,
        enforceIpAllowlist: Boolean(data?.enforceIpAllowlist),
      };

    },
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { saveEfiConfig } = await import("./billing/providers/efi-credentials.server");
    return saveEfiConfig(data, context.userId);
  });

/** Fase 02D — Feature Flags: consulta administrativa (autorização no servidor). */
export const getFeatureFlagsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { listFeatureFlags } = await import("./core/flags.server");
    return listFeatureFlags(supabaseAdmin, context.userId);
  });

/** Fase 02D — Feature Flags: altera UMA flag por vez, sem mass assignment. */
export const updateFeatureFlagAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { flag: string; value: boolean }) => ({
    flag: String(data?.flag ?? ""),
    value: data?.value,
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { setFeatureFlag } = await import("./core/flags.server");
    const result = await setFeatureFlag(supabaseAdmin, {
      userId: context.userId,
      flag: data.flag,
      value: data.value,
    });
    return { flags: result.flags };
  });
