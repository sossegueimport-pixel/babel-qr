/**
 * CORE / AccountMode (servidor) — resolve e persiste o modo atual da conta.
 * Reutiliza `resolveMerchantContext` do EntitlementService: nenhuma segunda
 * raiz decide sozinha se alguém é comerciante.
 */
import { resolveAccountMode, isAccountMode } from "./mode";
import type { AccountMode, AccountModeState } from "./mode";
import { resolveMerchantContext } from "../entitlement.server";
import type { MerchantContext } from "../entitlement.server";

type AnyClient = { from: (t: string) => any };

export interface AccountModeContext extends MerchantContext {
  mode: AccountModeState;
}

export async function loadAccountMode(db: AnyClient, userId: string): Promise<AccountModeContext> {
  const merchant = await resolveMerchantContext(db, userId);
  const { data: preference } = await db
    .from("account_preferences")
    .select("current_mode")
    .eq("user_id", userId)
    .maybeSingle();

  return {
    ...merchant,
    mode: resolveAccountMode({
      stored: preference?.current_mode ?? null,
      hasMerchant: Boolean(merchant.merchantId),
    }),
  };
}

export async function setAccountMode(
  db: AnyClient,
  userId: string,
  requested: string,
): Promise<AccountModeContext> {
  const current = await loadAccountMode(db, userId);
  if (!isAccountMode(requested) || !current.mode.available.includes(requested as AccountMode)) {
    // Pedido inválido não derruba a sessão: mantém o modo atual.
    return current;
  }

  await db
    .from("account_preferences")
    .upsert({ user_id: userId, current_mode: requested, updated_at: new Date().toISOString() });

  return {
    ...current,
    mode: { ...current.mode, current: requested as AccountMode },
  };
}
