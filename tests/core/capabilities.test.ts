import { describe, expect, it } from "vitest";
import { decideCapability, TRIAL_STATE } from "../../src/lib/core/capabilities";
import type { EntitlementState } from "../../src/lib/core/capabilities";
import { permissionsFor } from "../../src/lib/core/rbac";

const owner = permissionsFor({ orgRole: "owner", organizationId: "org-1" });
const attendant = permissionsFor({ orgRole: "attendant", organizationId: "org-1" });

const paid: EntitlementState = { paid: true, active: true, kind: "pass", validUntil: null };
const expired: EntitlementState = { paid: true, active: false, kind: "pass", validUntil: "2020-01-01T00:00:00Z" };

describe("capabilities", () => {
  it("bloqueia criação de QR sem pagamento confirmado", () => {
    expect(decideCapability("CAN_CREATE_QR", { permissions: owner, entitlement: TRIAL_STATE })).toEqual({
      allowed: false,
      reason: "payment_required",
    });
  });

  it("libera criação de QR com pacote pago ativo", () => {
    expect(decideCapability("CAN_CREATE_QR", { permissions: owner, entitlement: paid }).allowed).toBe(true);
  });

  it("bloqueia quando o pacote expirou", () => {
    expect(decideCapability("CAN_CREATE_QR", { permissions: owner, entitlement: expired })).toEqual({
      allowed: false,
      reason: "expired",
    });
  });

  it("atendente não cria QR nem equipe mesmo com pacote pago", () => {
    expect(decideCapability("CAN_CREATE_QR", { permissions: attendant, entitlement: paid })).toEqual({
      allowed: false,
      reason: "forbidden",
    });
    expect(decideCapability("CAN_CREATE_STAFF", { permissions: attendant, entitlement: paid }).allowed).toBe(false);
  });

  it("tradução permanece disponível no teste (demo controlada)", () => {
    expect(decideCapability("CAN_USE_TRANSLATION", { permissions: owner, entitlement: TRIAL_STATE }).allowed).toBe(
      true,
    );
  });
});
