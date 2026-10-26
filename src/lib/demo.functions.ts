import { createServerFn } from "@tanstack/react-start";
import { DEMO_GUEST_LANGUAGES, NATIVE_LANGUAGE } from "./languages";

async function currentClientHash() {
  const { hashClient, readRequestIp } = await import("./sessions.server");
  return hashClient(readRequestIp());
}

/** Cria uma sala temporária de demonstração com dois papéis distintos. */
export const createDemoRoom = createServerFn({ method: "POST" })
  .inputValidator((data: { guestLanguage?: string }) => {
    const guest = String(data?.guestLanguage ?? "en-US");
    if (!DEMO_GUEST_LANGUAGES.includes(guest)) throw new Error("Idioma não suportado.");
    return { guestLanguage: guest };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getDemoLimits, newDemoCode, newDemoToken } = await import("./demo.server");

    const limits = await getDemoLimits(supabaseAdmin);
    if (!limits.enabled) throw new Error("A demonstração está temporariamente indisponível.");

    const clientHash = await currentClientHash();
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await supabaseAdmin
      .from("demo_rooms")
      .select("id", { count: "exact", head: true })
      .eq("client_hash", clientHash)
      .gte("created_at", hourAgo);
    if ((count ?? 0) >= 10) {
      throw new Error("Muitas demonstrações iniciadas. Aguarde alguns minutos.");
    }

    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const { data: room, error } = await supabaseAdmin
      .from("demo_rooms")
      .insert({
        code: newDemoCode(),
        host_token: newDemoToken(),
        guest_token: newDemoToken(),
        host_language: NATIVE_LANGUAGE,
        guest_language: data.guestLanguage,
        client_hash: clientHash,
        expires_at: expiresAt,
      })
      .select("code, host_token, guest_token, host_language, guest_language, expires_at")
      .single();

    if (error || !room) throw new Error("Não foi possível abrir a demonstração agora.");

    const { recordActivity } = await import("./core/metrics/activity.server");
    await recordActivity({ kind: "demo_start", fromLanguage: room.host_language, toLanguage: room.guest_language });

    return {
      code: room.code,
      hostToken: room.host_token,
      guestToken: room.guest_token,
      hostLanguage: room.host_language,
      guestLanguage: room.guest_language,
      expiresAt: room.expires_at,
      maxSessionMinutes: limits.maxSessionMinutes,
    };
  });

/** Entrada em uma sala de demonstração — o papel vem do token, nunca da URL. */
export const joinDemoRoom = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string; token: string }) => ({
    code: String(data?.code ?? "").slice(0, 16).toUpperCase(),
    token: String(data?.token ?? "").slice(0, 64),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resolveDemoRoom, getDemoLimits } = await import("./demo.server");
    const resolved = await resolveDemoRoom(supabaseAdmin, data.code, data.token);
    if (!resolved) return null;
    const limits = await getDemoLimits(supabaseAdmin);
    const { room, role } = resolved;
    return {
      role,
      code: room.code,
      sourceLanguage: role === "host" ? room.host_language : room.guest_language,
      targetLanguage: role === "host" ? room.guest_language : room.host_language,
      expiresAt: room.expires_at,
      maxSessionMinutes: limits.maxSessionMinutes,
      enabled: limits.enabled,
    };
  });
