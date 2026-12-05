import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const PUBLIC_COLUMNS =
  "merchant_id, display_name, segment, description, country, region, city, neighborhood, address, lat, lng, phone, whatsapp, wechat, website, instagram, languages, amenities";

/** Ficha da vitrine do estabelecimento do usuário logado (RLS: dono/gestor). */
export const getMyListing = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id, name, country, native_language")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (!merchant) return null;
    const { data } = await context.supabase
      .from("merchant_listings")
      .select(`${PUBLIC_COLUMNS}, published, moderation_status, terms_accepted_at`)
      .eq("merchant_id", merchant.id)
      .maybeSingle();
    const { getWallet } = await import("./core/credits/credits.server");
    const wallet = await getWallet(context.supabase, { userId: context.userId, merchantId: merchant.id });
    return { merchant, listing: data, remainingMinutes: wallet.remainingMinutes };
  });

async function geocode(q: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
      { headers: { "User-Agent": "TouristTalk/1.0 (contato@pagcar.com.br)" } },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as { lat: string; lon: string }[];
    if (!rows[0]) return null;
    const lat = Number(rows[0].lat);
    const lng = Number(rows[0].lon);
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  } catch {
    return null;
  }
}

export const saveMyListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(async (data: Record<string, unknown>) => {
    const { sanitizeListing } = await import("./directory/listing");
    return { ...sanitizeListing(data ?? {}), acceptTerms: data?.["acceptTerms"] === true };
  })
  .handler(async ({ data, context }) => {
    const { acceptTerms, ...fields } = data;
    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id, native_language, available_languages")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (!merchant) throw new Error("Crie seu estabelecimento primeiro.");

    const { data: existing } = await context.supabase
      .from("merchant_listings")
      .select("terms_accepted_at")
      .eq("merchant_id", merchant.id)
      .maybeSingle();
    const termsAt = existing?.terms_accepted_at ?? (acceptTerms ? new Date().toISOString() : null);
    if (fields.published && !termsAt) {
      const { listingTexts, listingLang } = await import("./directory/visibility");
      throw new Error(listingTexts(listingLang(merchant.native_language)).termsRequired);
    }

    const place = [fields.address, fields.neighborhood, fields.city, fields.region, fields.country].filter(Boolean).join(", ");
    const coords = fields.city ? await geocode(place) : null;
    const languages = [merchant.native_language, ...(merchant.available_languages ?? [])];

    const { error } = await context.supabase.from("merchant_listings").upsert(
      { merchant_id: merchant.id, ...fields, terms_accepted_at: termsAt, lat: coords?.lat ?? null, lng: coords?.lng ?? null, languages },
      { onConflict: "merchant_id" },
    );
    if (error) throw new Error("Não foi possível salvar a ficha da vitrine.");
    return { ok: true, located: Boolean(coords) };
  });

/**
 * Leitura pública: fichas publicadas, aprovadas e com saldo acima do mínimo
 * (regra em directory/visibility.ts). O saldo é lido no servidor e nunca sai daqui.
 */
export const listPublicListings = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { createClient } = await import("@supabase/supabase-js");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const client = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data } = await client
      .from("merchant_listings")
      .select(PUBLIC_COLUMNS)
      .eq("published", true)
      .eq("moderation_status", "ok")
      .order("updated_at", { ascending: false })
      .limit(300);
    const rows = data ?? [];
    if (rows.length === 0) return [];

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getWallet } = await import("./core/credits/credits.server");
    const { isListingVisible } = await import("./directory/visibility");
    const { data: owners } = await supabaseAdmin
      .from("merchants")
      .select("id, owner_user_id")
      .in("id", rows.map((r) => r.merchant_id));
    const ownerOf = new Map((owners ?? []).map((o) => [o.id, o.owner_user_id as string | null]));
    const checks = await Promise.all(
      rows.map(async (r) => {
        const w = await getWallet(supabaseAdmin, { merchantId: r.merchant_id, userId: ownerOf.get(r.merchant_id) ?? null });
        return isListingVisible(w.remainingMinutes);
      }),
    );
    return rows.filter((_, i) => checks[i]);
  } catch {
    return [];
  }
});

/** Clique anônimo em contato da vitrine — só tipo, país e estabelecimento. */
export const trackListingClick = createServerFn({ method: "POST" })
  .inputValidator((d: { merchantId: string; action: string }) => {
    const merchantId = String(d?.merchantId ?? "");
    const action = String(d?.action ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(merchantId)) throw new Error("invalid");
    if (!["whatsapp", "call", "map", "website", "instagram"].includes(action)) throw new Error("invalid");
    return { merchantId, action };
  })
  .handler(async ({ data }) => {
    const { rateLimiter } = await import("./core/rate-limit");
    const { hashClient, readRequestIp } = await import("./sessions.server");
    const key = await hashClient(readRequestIp());
    if (!rateLimiter.check("listing.click", key).allowed) return { ok: false };
    // Só conta clique de ficha realmente publicada e aprovada na vitrine.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: listing } = await supabaseAdmin
      .from("merchant_listings")
      .select("merchant_id")
      .eq("merchant_id", data.merchantId)
      .eq("published", true)
      .eq("moderation_status", "ok")
      .maybeSingle();
    if (!listing) return { ok: false };
    const { recordActivity } = await import("./core/metrics/activity.server");
    await recordActivity({ kind: "listing_click", merchantId: data.merchantId, action: data.action });
    return { ok: true };
  });
