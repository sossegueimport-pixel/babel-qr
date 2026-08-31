/**
 * CORE / Authorization — RBAC único da plataforma.
 * O frontend pode usar isto para esconder botões, mas a decisão real
 * SEMPRE acontece no servidor (server fn + RLS), nunca no cliente.
 */

export type PlatformRole = "platform_owner" | "platform_admin";
export type OrgRole = "owner" | "admin" | "manager" | "attendant";
export type Role = PlatformRole | OrgRole | "user";

export type Permission =
  | "org.read"
  | "org.update"
  | "org.billing.manage"
  | "org.members.read"
  | "org.members.manage"
  | "org.qr.read"
  | "org.qr.manage"
  | "org.stations.manage"
  | "org.sessions.read"
  | "org.usage.read"
  | "attendance.serve"
  | "attendance.availability"
  | "platform.orgs.read"
  | "platform.plans.manage"
  | "platform.prices.manage"
  | "platform.audit.read";

const ORG_MATRIX: Record<OrgRole, Permission[]> = {
  owner: [
    "org.read",
    "org.update",
    "org.billing.manage",
    "org.members.read",
    "org.members.manage",
    "org.qr.read",
    "org.qr.manage",
    "org.stations.manage",
    "org.sessions.read",
    "org.usage.read",
    "attendance.serve",
    "attendance.availability",
  ],
  admin: [
    "org.read",
    "org.update",
    "org.billing.manage",
    "org.members.read",
    "org.members.manage",
    "org.qr.read",
    "org.qr.manage",
    "org.stations.manage",
    "org.sessions.read",
    "org.usage.read",
    "attendance.serve",
    "attendance.availability",
  ],
  manager: [
    "org.read",
    "org.members.read",
    "org.members.manage",
    "org.qr.read",
    "org.qr.manage",
    "org.stations.manage",
    "org.sessions.read",
    "org.usage.read",
    "attendance.serve",
    "attendance.availability",
  ],
  attendant: ["org.read", "org.qr.read", "attendance.serve", "attendance.availability"],
};

const PLATFORM_MATRIX: Record<PlatformRole, Permission[]> = {
  platform_owner: [
    "platform.orgs.read",
    "platform.plans.manage",
    "platform.prices.manage",
    "platform.audit.read",
  ],
  platform_admin: ["platform.orgs.read", "platform.plans.manage", "platform.audit.read"],
};

export interface AuthorizationContext {
  /** Papel na plataforma, quando houver. */
  platformRole?: PlatformRole | null;
  /** Papel do usuário DENTRO da organização avaliada. */
  orgRole?: OrgRole | null;
  /** Organização à qual o vínculo pertence (resolvida no servidor). */
  organizationId?: string | null;
}

/** Permissões efetivas do contexto (nunca a partir de dados enviados pelo cliente). */
export function permissionsFor(ctx: AuthorizationContext): Set<Permission> {
  const out = new Set<Permission>();
  if (ctx.platformRole) for (const p of PLATFORM_MATRIX[ctx.platformRole]) out.add(p);
  if (ctx.orgRole) for (const p of ORG_MATRIX[ctx.orgRole]) out.add(p);
  return out;
}

export function can(ctx: AuthorizationContext, permission: Permission): boolean {
  return permissionsFor(ctx).has(permission);
}

/**
 * Isolamento multi-tenant: só há acesso quando o recurso pertence à
 * organização do vínculo do usuário. Administradores de plataforma são
 * a única exceção e apenas para leitura de operação.
 */
export function canAccessOrganization(
  ctx: AuthorizationContext,
  resourceOrganizationId: string | null | undefined,
): boolean {
  if (!resourceOrganizationId) return false;
  if (ctx.platformRole) return true;
  return Boolean(ctx.organizationId) && ctx.organizationId === resourceOrganizationId;
}
