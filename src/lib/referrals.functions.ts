import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function referralsEnabled() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { readFeatureFlags } = await import("./core/flags.server");
  const flags = await readFeatureFlags(supabaseAdmin);
  return { enabled: flags.REFERRALS_ENABLED, supabaseAdmin };
}

/** Código, link e números do próprio usuário. */
export const getMyReferrals = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { enabled, supabaseAdmin } = await referralsEnabled();
    if (!enabled) return { enabled: false as const };
    const { ensureReferralCode, summarizeReferrals } = await import("./core/referrals/referrals.server");
    const code = await ensureReferralCode(supabaseAdmin, context.userId);
    const summary = await summarizeReferrals(context.supabase, context.userId);
    return { enabled: true as const, code, link: `https://touristtalk.com.br/r/${code}`, ...summary };
  });

/** Chamado após login/cadastro com o código guardado do link. */
export const claimReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { code: string }) => ({ code: String(data?.code ?? "").slice(0, 16) }))
  .handler(async ({ data, context }) => {
    const { enabled, supabaseAdmin } = await referralsEnabled();
    if (!enabled) return { ok: false as const, reason: "referrals_disabled" };
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const createdAt = u?.user?.created_at ? new Date(u.user.created_at) : new Date(0);
    const { attributeReferral } = await import("./core/referrals/referrals.server");
    return attributeReferral(supabaseAdmin, {
      referredUserId: context.userId,
      referredCreatedAt: createdAt,
      rawCode: data.code,
    });
  });
