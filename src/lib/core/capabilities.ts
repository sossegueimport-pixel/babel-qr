/**
 * CORE / Capabilities — decisão única de "esta conta PODE executar esta ação?".
 * Combina RBAC (papel) com Entitlement (pacote pago ativo).
 * A interface pode usar isto para esconder botões, mas a decisão real
 * acontece sempre no servidor (ver core/entitlement.server.ts).
 */
import type { Permission } from "./rbac";

export type Capability =
  | "CAN_CREATE_QR"
  | "CAN_SHARE_QR"
  | "CAN_RECEIVE_CALL"
  | "CAN_CREATE_STAFF"
  | "CAN_USE_TRANSLATION"
  | "CAN_USE_OFFLINE"
  | "CAN_CREATE_TOURIST_QR"
  | "CAN_USE_API";

/** Estado comercial da organização, sempre resolvido no servidor. */
export interface EntitlementState {
  /** Pagamento confirmado por webhook validado. */
  paid: boolean;
  /** Dentro da vigência (passe ou assinatura). */
  active: boolean;
  kind: "none" | "trial" | "pass" | "subscription";
  validUntil: string | null;
}

export const TRIAL_STATE: EntitlementState = {
  paid: false,
  active: true,
  kind: "trial",
  validUntil: null,
};

/** Capacidades que exigem pacote pago vigente. */
const REQUIRES_PAID: Capability[] = [
  "CAN_CREATE_QR",
  "CAN_SHARE_QR",
  "CAN_RECEIVE_CALL",
  "CAN_CREATE_STAFF",
  "CAN_USE_OFFLINE",
  "CAN_CREATE_TOURIST_QR",
  "CAN_USE_API",
];

const REQUIRED_PERMISSION: Partial<Record<Capability, Permission>> = {
  CAN_CREATE_QR: "org.qr.manage",
  CAN_SHARE_QR: "org.qr.read",
  CAN_RECEIVE_CALL: "attendance.serve",
  CAN_CREATE_STAFF: "org.members.manage",
  CAN_USE_OFFLINE: "org.read",
  CAN_CREATE_TOURIST_QR: "org.read",
  CAN_USE_API: "org.update",
};

export type CapabilityDecision =
  | { allowed: true }
  | { allowed: false; reason: "forbidden" | "payment_required" | "expired" };

export function decideCapability(
  capability: Capability,
  ctx: { permissions: Set<Permission> | readonly Permission[]; entitlement: EntitlementState },
): CapabilityDecision {
  const perms = ctx.permissions instanceof Set ? ctx.permissions : new Set(ctx.permissions);
  const required = REQUIRED_PERMISSION[capability];
  if (required && !perms.has(required)) return { allowed: false, reason: "forbidden" };

  if (REQUIRES_PAID.includes(capability)) {
    const e = ctx.entitlement;
    if (!e.paid) return { allowed: false, reason: "payment_required" };
    if (!e.active) return { allowed: false, reason: "expired" };
  }
  return { allowed: true };
}

export function capabilityMessage(reason: "forbidden" | "payment_required" | "expired"): string {
  if (reason === "forbidden") return "Seu perfil não tem permissão para esta ação.";
  if (reason === "expired") return "Seu pacote expirou. Renove para voltar a usar este recurso.";
  return "Escolha um pacote e conclua o pagamento para liberar este recurso.";
}
