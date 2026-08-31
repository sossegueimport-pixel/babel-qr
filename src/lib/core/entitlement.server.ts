/**
 * CORE / EntitlementService (servidor) — fonte única de verdade sobre
 * "quem é o usuário nesta organização" e "o que o pacote pago libera".
 * Toda server fn sensível deve passar por `assertCapability`.
 */
import type { OfflineSource } from "./offline/eligibility";
import { decideCapability, capabilityMessage, TRIAL_STATE } from "./capabilities";
import type { Capability, EntitlementState } from "./capabilities";
import { permissionsFor } from "./rbac";
import type { OrgRole } from "./rbac";

type AnyClient = { from: (t: string) => any };

export interface MerchantContext {
  merchantId: string | null;
  orgRole: OrgRole | null;
}

/** Resolve o vínculo do usuário SEM confiar em nada vindo do cliente. */
export async function resolveMerchantContext(db: AnyClient, userId: string): Promise<MerchantContext> {
  const { data: owned } = await db
    .from("merchants")
    .select("id")
    .eq("owner_user_id", userId)
    .maybeSingle();
  if (owned) return { merchantId: owned.id as string, orgRole: "owner" };

  const { data: member } = await db
    .from("merchant_members")
    .select("merchant_id, role")
    .eq("user_id", userId)
    .maybeSingle();
  if (member) return { merchantId: member.merchant_id as string, orgRole: member.role as OrgRole };

  return { merchantId: null, orgRole: null };
}

/**
 * Fonte comercial do direito: assinatura ativa ou passe pago dentro da
 * vigência. Usada tanto pelas capacidades quanto pelo módulo offline.
 */
export async function resolveBillingSource(
  db: AnyClient,
  merchantId: string,
): Promise<OfflineSource | null> {
  const { data: subscription } = await db
    .from("merchant_subscriptions")
    .select("status, current_period_start, current_period_end")
    .eq("merchant_id", merchantId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (subscription && subscription.status === "active") {
    return {
      kind: "subscription",
      paid: true,
      startsAt: subscription.current_period_start ?? new Date(0).toISOString(),
      endsAt: subscription.current_period_end ?? null,
      status: "active",
    };
  }

  const { data: pass } = await db
    .from("payments")
    .select("kind, status, paid_at")
    .eq("merchant_id", merchantId)
    .eq("status", "paid")
    .order("paid_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (pass?.paid_at) {
    const { data: plan } = await db
      .from("plans")
      .select("code, kind, duration_hours")
      .eq("kind", "pass")
      .order("duration_hours", { ascending: true })
      .limit(1)
      .maybeSingle();
    const hours = (plan?.duration_hours as number | null) ?? 24;
    const startsAt = new Date(pass.paid_at as string);
    return {
      kind: hours <= 24 ? "daily_pass" : hours <= 72 ? "multi_day_pass" : "weekly_pass",
      paid: true,
      startsAt: startsAt.toISOString(),
      endsAt: new Date(startsAt.getTime() + hours * 3600_000).toISOString(),
      status: "active",
    };
  }

  return null;
}

export async function resolveEntitlementState(
  db: AnyClient,
  merchantId: string | null,
  now: Date = new Date(),
): Promise<EntitlementState> {
  if (!merchantId) return { ...TRIAL_STATE, kind: "none", active: false };
  const source = await resolveBillingSource(db, merchantId);
  if (!source) return TRIAL_STATE;
  const active = !source.endsAt || new Date(source.endsAt).getTime() > now.getTime();
  return {
    paid: true,
    active,
    kind: source.kind === "subscription" ? "subscription" : "pass",
    validUntil: source.endsAt,
  };
}

export interface CapabilityContext extends MerchantContext {
  entitlement: EntitlementState;
}

export async function loadCapabilityContext(db: AnyClient, userId: string): Promise<CapabilityContext> {
  const ctx = await resolveMerchantContext(db, userId);
  const entitlement = await resolveEntitlementState(db, ctx.merchantId);
  return { ...ctx, entitlement };
}

/** Erro amigável quando a conta não pode executar a ação. */
export async function assertCapability(
  db: AnyClient,
  userId: string,
  capability: Capability,
): Promise<CapabilityContext & { merchantId: string }> {
  const ctx = await loadCapabilityContext(db, userId);
  if (!ctx.merchantId) throw new Error("Cadastre seu estabelecimento antes de continuar.");
  const decision = decideCapability(capability, {
    permissions: permissionsFor({ orgRole: ctx.orgRole, organizationId: ctx.merchantId }),
    entitlement: ctx.entitlement,
  });
  if (!decision.allowed) throw new Error(capabilityMessage(decision.reason));
  return { ...ctx, merchantId: ctx.merchantId };
}
