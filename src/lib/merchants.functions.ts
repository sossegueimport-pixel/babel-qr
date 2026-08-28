import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMyMerchant = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("merchants")
      .select("id, name, slug, category, native_language, available_languages, active")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    return data ?? null;
  });

export const createMerchant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { name: string; category: string }) => {
    const name = String(data?.name ?? "").trim().slice(0, 60);
    if (name.length < 2) throw new Error("Informe o nome do estabelecimento.");
    return { name, category: String(data?.category ?? "restaurante").slice(0, 40) };
  })
  .handler(async ({ data, context }) => {
    const base = data.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    const slug = `${base || "ponto"}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: merchant, error } = await context.supabase
      .from("merchants")
      .insert({
        owner_user_id: context.userId,
        name: data.name,
        category: data.category,
        slug,
        native_language: "pt-BR",
        available_languages: ["en-US", "es-ES"],
      })
      .select("id, name, slug, category, native_language, available_languages, active")
      .single();

    if (error) throw new Error("Não foi possível criar o ponto de tradução.");
    return merchant;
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
