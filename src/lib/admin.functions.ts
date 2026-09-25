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

/* ───────────── Fase Financeira 02 — custo, margem e pacotes ───────────── */

async function readPricingConfig(db: any) {
  const { resolvePricingConfig } = await import("./core/packages/pricing");
  const { data } = await db.from("admin_settings").select("value").eq("key", "cost_estimates").maybeSingle();
  return { raw: (data?.value ?? {}) as Record<string, unknown>, config: resolvePricingConfig(data?.value) };
}

export const getPricingAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { computeEconomics } = await import("./core/packages/pricing");
    const { config } = await readPricingConfig(supabaseAdmin);
    const { data: plans } = await supabaseAdmin
      .from("plans")
      .select("id, code, name, monthly_minutes, active, featured, sort_order")
      .eq("kind", "pass")
      .order("sort_order");
    const ids = (plans ?? []).map((p: any) => p.id);
    const { data: prices } = ids.length
      ? await supabaseAdmin
          .from("plan_prices")
          .select("plan_id, amount_cents, currency")
          .in("plan_id", ids)
          .eq("country", "BR")
      : { data: [] as any[] };
    const packages = (plans ?? []).map((p: any) => {
      const price = (prices ?? []).find((pr: any) => pr.plan_id === p.id);
      const minutes = Number(p.monthly_minutes ?? 0);
      const amountCents = Number(price?.amount_cents ?? 0);
      return {
        id: p.id as string,
        code: p.code as string,
        name: p.name as string,
        minutes,
        amountCents,
        active: Boolean(p.active),
        featured: Boolean(p.featured),
        sortOrder: Number(p.sort_order ?? 0),
        economics: computeEconomics({ minutes, amountCents }, config),
      };
    });
    return { config, packages };
  });

export const updatePricingConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: Record<string, unknown>) => data ?? {})
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resolvePricingConfig, pricingConfigToJson } = await import("./core/packages/pricing");
    const next = resolvePricingConfig(data);
    if (next.minimumMarginPercent > next.targetMarginPercent) {
      throw new Error("A margem mínima não pode ser maior que a margem alvo.");
    }
    const { raw } = await readPricingConfig(supabaseAdmin);
    // Preserva campos antigos da mesma chave (sem segunda configuração paralela).
    const value = { ...raw, ...pricingConfigToJson(next) };
    await supabaseAdmin
      .from("admin_settings")
      .upsert({ key: "cost_estimates", value: value as any, updated_at: new Date().toISOString() });
    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: context.userId,
      action: "PRICING_CONFIG_UPDATED",
      metadata: pricingConfigToJson(next) as any,
    });
    return next;
  });

export const savePackageAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      id?: string | null;
      code?: string;
      name: string;
      minutes: number;
      amountCents: number;
      active: boolean;
      featured: boolean;
      sortOrder: number;
      override?: boolean;
      overrideReason?: string | null;
    }) => {
      const name = String(d?.name ?? "").trim().slice(0, 60);
      const minutes = Math.floor(Number(d?.minutes));
      const amountCents = Math.floor(Number(d?.amountCents));
      const sortOrder = Math.floor(Number(d?.sortOrder ?? 0));
      if (!name) throw new Error("Informe o nome do pacote.");
      if (!Number.isFinite(minutes) || minutes < 1 || minutes > 100000) throw new Error("Minutos inválidos.");
      if (!Number.isFinite(amountCents) || amountCents < 100 || amountCents > 10_000_000) throw new Error("Preço inválido.");
      const id = typeof d?.id === "string" && /^[0-9a-f-]{36}$/i.test(d.id) ? d.id : null;
      const code = String(d?.code ?? "").trim().toLowerCase();
      if (!id && !/^[a-z0-9_]{3,40}$/.test(code)) throw new Error("Código inválido (a-z, 0-9, _).");
      return {
        id,
        code,
        name,
        minutes,
        amountCents,
        active: Boolean(d?.active),
        featured: Boolean(d?.featured),
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
        override: Boolean(d?.override),
        overrideReason: d?.overrideReason ? String(d.overrideReason).slice(0, 300) : null,
      };
    },
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { computeEconomics, decidePublish } = await import("./core/packages/pricing");
    const { config } = await readPricingConfig(supabaseAdmin);
    const econ = computeEconomics(data, config);
    const decision = decidePublish(econ, data);
    if (!decision.allowed) {
      throw new Error(
        decision.reason === "below_minimum_margin"
          ? `Margem abaixo do mínimo (${config.minimumMarginPercent}%). Ajuste o preço ou use override com motivo.`
          : "Override exige motivo com ao menos 10 caracteres.",
      );
    }
    const planFields = {
      name: data.name,
      monthly_minutes: data.minutes,
      active: data.active,
      featured: data.featured,
      sort_order: data.sortOrder,
      estimated_provider_cost_cents: econ.estimatedCostCents,
    };
    let planId = data.id;
    if (planId) {
      const { error } = await supabaseAdmin.from("plans").update(planFields).eq("id", planId).eq("kind", "pass");
      if (error) throw new Error("Não foi possível salvar o pacote.");
    } else {
      const { data: row, error } = await supabaseAdmin
        .from("plans")
        .insert({ ...planFields, code: data.code, kind: "pass", duration_hours: 87600 })
        .select("id")
        .single();
      if (error || !row) throw new Error("Não foi possível criar o pacote (código já existe?).");
      planId = row.id as string;
    }
    const { data: existing } = await supabaseAdmin
      .from("plan_prices")
      .select("id")
      .eq("plan_id", planId)
      .eq("country", "BR")
      .maybeSingle();
    if (existing) {
      await supabaseAdmin.from("plan_prices").update({ amount_cents: data.amountCents, active: true }).eq("id", existing.id);
    } else {
      await supabaseAdmin.from("plan_prices").insert({
        plan_id: planId,
        country: "BR",
        currency: "BRL",
        amount_cents: data.amountCents,
        provider: "efi",
        active: true,
      });
    }
    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: context.userId,
      action: decision.override ? "PACKAGE_SAVED_MARGIN_OVERRIDE" : "PACKAGE_SAVED",
      metadata: {
        planId,
        minutes: data.minutes,
        amountCents: data.amountCents,
        active: data.active,
        marginPercent: econ.marginPercent,
        overrideReason: decision.override ? data.overrideReason : null,
      } as any,
    });
    return { id: planId, economics: econ };
  });
