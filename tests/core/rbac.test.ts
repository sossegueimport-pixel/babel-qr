import { describe, expect, it } from "vitest";
import { can, canAccessOrganization, permissionsFor } from "@/lib/core/rbac";

const ORG_A = "org-a";
const ORG_B = "org-b";

describe("RBAC — permissões por papel", () => {
  it("owner administra billing e equipe", () => {
    const ctx = { orgRole: "owner" as const, organizationId: ORG_A };
    expect(can(ctx, "org.billing.manage")).toBe(true);
    expect(can(ctx, "org.members.manage")).toBe(true);
  });

  it("manager não administra billing", () => {
    const ctx = { orgRole: "manager" as const, organizationId: ORG_A };
    expect(can(ctx, "org.billing.manage")).toBe(false);
    expect(can(ctx, "org.qr.manage")).toBe(true);
  });

  it("attendant só atende e controla disponibilidade", () => {
    const ctx = { orgRole: "attendant" as const, organizationId: ORG_A };
    expect(can(ctx, "attendance.serve")).toBe(true);
    expect(can(ctx, "attendance.availability")).toBe(true);
    expect(can(ctx, "org.members.manage")).toBe(false);
    expect(can(ctx, "org.qr.manage")).toBe(false);
    expect(can(ctx, "org.usage.read")).toBe(false);
  });

  it("usuário sem vínculo não tem nenhuma permissão", () => {
    expect(permissionsFor({}).size).toBe(0);
  });

  it("papel de organização não concede permissão de plataforma", () => {
    expect(can({ orgRole: "owner", organizationId: ORG_A }, "platform.plans.manage")).toBe(false);
  });

  it("platform_admin não gerencia preços; platform_owner sim", () => {
    expect(can({ platformRole: "platform_admin" }, "platform.prices.manage")).toBe(false);
    expect(can({ platformRole: "platform_owner" }, "platform.prices.manage")).toBe(true);
  });
});

describe("Isolamento multi-tenant", () => {
  it("empresa A jamais acessa recurso da empresa B", () => {
    const a = { orgRole: "owner" as const, organizationId: ORG_A };
    expect(canAccessOrganization(a, ORG_A)).toBe(true);
    expect(canAccessOrganization(a, ORG_B)).toBe(false);
  });

  it("recurso sem organização é negado", () => {
    expect(canAccessOrganization({ orgRole: "owner", organizationId: ORG_A }, null)).toBe(false);
    expect(canAccessOrganization({ orgRole: "owner", organizationId: ORG_A }, undefined)).toBe(false);
  });

  it("usuário sem vínculo é negado mesmo informando organização", () => {
    expect(canAccessOrganization({ organizationId: null }, ORG_A)).toBe(false);
  });

  it("admin de plataforma atravessa tenants (exceção explícita)", () => {
    expect(canAccessOrganization({ platformRole: "platform_admin" }, ORG_B)).toBe(true);
  });
});
