import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMyMerchant = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("merchants")
      .select(
        "id, name, slug, category, native_language, available_languages, active, country, currency, locale, timezone, billing_status, is_available, last_seen_at",
      )
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    return data ?? null;
  });

export const createMerchant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { name: string; category: string; country: string }) => {
    const name = String(data?.name ?? "").trim().slice(0, 60);
    if (name.length < 2) throw new Error("Informe o nome do estabelecimento.");
    const country = String(data?.country ?? "").toUpperCase().slice(0, 2);
    if (!country) throw new Error("Confirme o país do estabelecimento.");
    return { name, category: String(data?.category ?? "restaurante").slice(0, 40), country };
  })
  .handler(async ({ data, context }) => {
    const { getCountry, isSupportedCountry } = await import("./billing/countries");
    if (!isSupportedCountry(data.country)) throw new Error("País não suportado no momento.");
    const country = getCountry(data.country);

    const base = data.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    const slug = `${base || "ponto"}-${Math.random().toString(36).slice(2, 6)}`;

    const available = ["pt-BR", "en-US", "es-ES"].filter((c) => c !== country.defaultLanguage);

    const { data: merchant, error } = await context.supabase
      .from("merchants")
      .insert({
        owner_user_id: context.userId,
        name: data.name,
        category: data.category,
        slug,
        native_language: country.defaultLanguage,
        available_languages: available,
        country: country.code,
        currency: country.currency,
        locale: country.locale,
        timezone: country.timezone,
      })
      .select(
        "id, name, slug, category, native_language, available_languages, active, country, currency, locale, timezone, billing_status, is_available, last_seen_at",
      )
      .single();

    if (error) throw new Error("Não foi possível criar o ponto de tradução.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: context.userId,
      merchant_id: merchant.id,
      action: "QR_CREATED",
      metadata: { country: country.code },
    });

    return merchant;
  });

export const setAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { available: boolean }) => ({ available: Boolean(data?.available) }))
  .handler(async ({ data, context }) => {
    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (!merchant) throw new Error("Crie seu ponto de tradução primeiro.");

    await context.supabase
      .from("merchants")
      .update({ is_available: data.available, last_seen_at: new Date().toISOString() })
      .eq("id", merchant.id);

    return { available: data.available };
  });

export const updateMerchantProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { country?: string; category?: string; timezone?: string }) => ({
    country: data?.country ? String(data.country).toUpperCase().slice(0, 2) : undefined,
    category: data?.category ? String(data.category).slice(0, 40) : undefined,
    timezone: data?.timezone ? String(data.timezone).slice(0, 60) : undefined,
  }))
  .handler(async ({ data, context }) => {
    const { getCountry, isSupportedCountry } = await import("./billing/countries");
    const patch: {
      country?: string;
      currency?: string;
      locale?: string;
      timezone?: string;
      category?: string;
    } = {};

    if (data.country) {
      if (!isSupportedCountry(data.country)) throw new Error("País não suportado no momento.");
      const c = getCountry(data.country);
      patch.country = c.code;
      patch.currency = c.currency;
      patch.locale = c.locale;
      patch.timezone = c.timezone;
    }
    if (data.timezone) patch.timezone = data.timezone;
    if (data.category) patch.category = data.category;

    const { data: updated, error } = await context.supabase
      .from("merchants")
      .update(patch)
      .eq("owner_user_id", context.userId)
      .select(
        "id, name, slug, category, native_language, available_languages, active, country, currency, locale, timezone, billing_status, is_available, last_seen_at",
      )
      .single();
    if (error) throw new Error("Não foi possível atualizar o perfil.");
    return updated;
  });

export const getMerchantStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { merchantId: string }) => ({ merchantId: String(data?.merchantId ?? "") }))
  .handler(async ({ data, context }) => {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = `${today.slice(0, 7)}-01`;

    const { data: rows } = await context.supabase
      .from("usage_daily")
      .select("date, session_count, duration_seconds")
      .eq("merchant_id", data.merchantId)
      .gte("date", monthStart);

    const todayRow = (rows ?? []).find((r) => r.date === today);
    const monthSeconds = (rows ?? []).reduce((acc, r) => acc + r.duration_seconds, 0);

    const { count: activeNow } = await context.supabase
      .from("translation_sessions")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", data.merchantId)
      .eq("status", "active");

    return {
      sessionsToday: todayRow?.session_count ?? 0,
      minutesToday: Math.round((todayRow?.duration_seconds ?? 0) / 60),
      minutesMonth: Math.round(monthSeconds / 60),
      activeNow: activeNow ?? 0,
    };
  });
