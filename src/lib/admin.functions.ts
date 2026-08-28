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

    return {
      merchants: merchants ?? 0,
      sessions: sessions ?? 0,
      activeSessions: active ?? 0,
      errors: errors ?? 0,
      totalMinutes: Math.round(totalSeconds / 60),
      // Estimativa apenas indicativa; o custo real do Azure é cobrado
      // separadamente por áudio de entrada, texto e áudio de saída.
      estimatedCostUsd: Number(((totalSeconds / 60) * 0.06).toFixed(2)),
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
