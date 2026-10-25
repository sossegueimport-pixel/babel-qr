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
      .select("id, name, country")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (!merchant) return null;
    const { data } = await context.supabase
      .from("merchant_listings")
      .select(`${PUBLIC_COLUMNS}, published, moderation_status`)
      .eq("merchant_id", merchant.id)
      .maybeSingle();
    return { merchant, listing: data };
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
    return sanitizeListing(data ?? {});
  })
  .handler(async ({ data, context }) => {
    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id, native_language, available_languages")
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (!merchant) throw new Error("Crie seu estabelecimento primeiro.");

    const place = [data.address, data.neighborhood, data.city, data.region, data.country].filter(Boolean).join(", ");
    const coords = data.city ? await geocode(place) : null;
    const languages = [merchant.native_language, ...(merchant.available_languages ?? [])];

    const { error } = await context.supabase.from("merchant_listings").upsert(
      { merchant_id: merchant.id, ...data, lat: coords?.lat ?? null, lng: coords?.lng ?? null, languages },
      { onConflict: "merchant_id" },
    );
    if (error) throw new Error("Não foi possível salvar a ficha da vitrine.");
    return { ok: true, located: Boolean(coords) };
  });

/** Leitura pública: somente fichas publicadas e não moderadas (RLS anon). */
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
    return data ?? [];
  } catch {
    return [];
  }
});
