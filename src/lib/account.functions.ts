import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Área logada — uma única chamada devolve tudo que o dashboard precisa:
 * quem é a pessoa, quais modos ela tem, qual está ativo e quanto saldo existe.
 * Nenhuma tela decide acesso por conta própria.
 */
export const getMyWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId, claims } = context;
    const { loadAccountMode } = await import("./core/account/mode.server");
    const { getWallet } = await import("./core/credits/credits.server");
    const { resolveEntitlementState } = await import("./core/entitlement.server");

    const account = await loadAccountMode(supabase, userId);
    const [wallet, entitlement, adminRow, attendant, merchantRow] = await Promise.all([
      getWallet(supabase, { userId, merchantId: account.merchantId }),
      resolveEntitlementState(supabase, account.merchantId),
      supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
      supabase.from("attendant_profiles").select("id, status").eq("user_id", userId).maybeSingle(),
      account.merchantId
        ? supabase.from("merchants").select("id, name, country, currency").eq("id", account.merchantId).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const email = (claims as { email?: string } | null)?.email ?? null;
    const displayName = email?.split("@")[0] ?? "visitante";

    return {
      userId,
      displayName,
      email,
      mode: account.mode,
      orgRole: account.orgRole,
      merchant: merchantRow.data ?? null,
      admin: Boolean(adminRow.data),
      attendant: Boolean(attendant.data),
      wallet,
      entitlement,
    };
  });

export const switchAccountMode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { mode: string }) => ({ mode: String(data?.mode ?? "") }))
  .handler(async ({ data, context }) => {
    const { setAccountMode } = await import("./core/account/mode.server");
    const result = await setAccountMode(context.supabase, context.userId, data.mode);
    return result.mode;
  });
