import { describe, expect, it } from "vitest";
import { decideTranslationAccess } from "../../src/lib/core/authorization.server";
import { TRIAL_STATE } from "../../src/lib/core/capabilities";

const allowedCapability = { allowed: true as const };
const deniedEntitlement = { allowed: false as const, reason: "payment_required" as const };

function access(overrides: Partial<Parameters<typeof decideTranslationAccess>[0]> = {}) {
  return decideTranslationAccess({
    authenticated: true,
    ownsSession: true,
    capability: allowedCapability,
    featureEnabled: true,
    walletActive: true,
    rateAllowed: true,
    ...overrides,
  });
}

describe("authorization root for translation", () => {
  it("denies unauthenticated callers", () => {
    expect(access({ authenticated: false })).toEqual({ allowed: false, reason: "unauthenticated" });
  });

  it("denies a session owned by another user", () => {
    expect(access({ ownsSession: false })).toEqual({ allowed: false, reason: "ownership" });
  });

  it("denies without entitlement", () => {
    expect(access({ capability: deniedEntitlement })).toEqual({ allowed: false, reason: "entitlement" });
  });

  it("denies when the global translation flag is off", () => {
    expect(access({ featureEnabled: false })).toEqual({ allowed: false, reason: "feature_disabled" });
  });

  it("denies when the wallet has no available credits", () => {
    expect(access({ walletActive: false })).toEqual({ allowed: false, reason: "credits" });
  });

  it("denies an exceeded rate limit", () => {
    expect(access({ rateAllowed: false })).toEqual({ allowed: false, reason: "rate_limited" });
  });

  it("allows only after every gate passes", () => {
    expect(access()).toEqual({ allowed: true });
  });

  it("does not mistake the trial entitlement for paid access", () => {
    expect(deniedEntitlement.reason).toBe("payment_required");
    expect(TRIAL_STATE.paid).toBe(false);
  });
});

describe("assertSessionOwnership", () => {
  function db(session: any, merchants: any[] = [], members: any[] = []) {
    const table = (rows: any[]) => {
      const q: any = {
        _rows: rows,
        select: () => q,
        eq: (col: string, val: any) => {
          q._rows = q._rows.filter((r: any) => r[col] === val);
          return q;
        },
        maybeSingle: async () => ({ data: q._rows[0] ?? null }),
      };
      return q;
    };
    return {
      from: (name: string) =>
        table(
          name === "translation_sessions"
            ? session
              ? [session]
              : []
            : name === "merchants"
              ? merchants
              : name === "merchant_members"
                ? members
                : [],
        ),
    };
  }

  it("aceita o dono autenticado da sessão", async () => {
    const { assertSessionOwnership } = await import("@/lib/core/authorization.server");
    const session = { id: "s1", status: "active", merchant_id: null, user_id: "u1", attendant_user_id: null, client_hash: null };
    await expect(
      assertSessionOwnership(db(session), "s1", { userId: "u1", clientHash: null }),
    ).resolves.toMatchObject({ id: "s1" });
  });

  it("nega usuário A usando sessão de B (IDOR)", async () => {
    const { assertSessionOwnership } = await import("@/lib/core/authorization.server");
    const session = { id: "s1", status: "active", merchant_id: null, user_id: "u2", attendant_user_id: null, client_hash: null };
    await expect(
      assertSessionOwnership(db(session), "s1", { userId: "u1", clientHash: null }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("aceita sessão anônima do mesmo dispositivo", async () => {
    const { assertSessionOwnership } = await import("@/lib/core/authorization.server");
    const session = { id: "s1", status: "active", merchant_id: null, user_id: null, attendant_user_id: null, client_hash: "abc" };
    await expect(
      assertSessionOwnership(db(session), "s1", { userId: null, clientHash: "abc" }),
    ).resolves.toMatchObject({ id: "s1" });
  });

  it("nega dispositivo diferente em sessão anônima", async () => {
    const { assertSessionOwnership } = await import("@/lib/core/authorization.server");
    const session = { id: "s1", status: "active", merchant_id: null, user_id: null, attendant_user_id: null, client_hash: "abc" };
    await expect(
      assertSessionOwnership(db(session), "s1", { userId: null, clientHash: "zzz" }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("nega sessão inexistente", async () => {
    const { assertSessionOwnership } = await import("@/lib/core/authorization.server");
    await expect(
      assertSessionOwnership(db(null), "s404", { userId: "u1", clientHash: null }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("shared session operations deny removed attendants and preserve current members", async () => {
    const { assertSessionOwnership } = await import("@/lib/core/authorization.server");
    const session = { id: "s1", status: "active", merchant_id: "m1", user_id: null, attendant_user_id: "u1", client_hash: null };
    await expect(assertSessionOwnership(db(session, [], [{ id: "member", merchant_id: "m1", user_id: "u1" }]), "s1", { userId: "u1", clientHash: null })).resolves.toMatchObject({ id: "s1" });
    await expect(assertSessionOwnership(db(session), "s1", { userId: "u1", clientHash: null })).rejects.toMatchObject({ code: "forbidden" });
  });
});

describe("assertDemoSessionOwnership", () => {
  function db(session: any, room: any) {
    const rows: Record<string, any[]> = {
      translation_sessions: session ? [session] : [],
      demo_rooms: room ? [room] : [],
    };
    return {
      from: (name: string) => {
        const q: any = {
          _rows: rows[name] ?? [],
          select: () => q,
          eq: (col: string, val: unknown) => {
            q._rows = q._rows.filter((r: any) => r[col] === val);
            return q;
          },
          maybeSingle: async () => ({ data: q._rows[0] ?? null }),
        };
        return q;
      },
    };
  }

  const room = {
    id: "r1", code: "ROOM1234", host_token: "host-token", guest_token: "guest-token",
    host_language: "pt-BR", guest_language: "en-US", sessions_used: 0,
    expires_at: new Date(Date.now() + 60_000).toISOString(), client_hash: null,
  };
  const session = {
    id: "s1", status: "active", merchant_id: null, user_id: null,
    attendant_user_id: null, client_hash: "guest-device", started_at: new Date().toISOString(),
    source_language: "en-US", target_language: "pt-BR",
  };

  it("aceita o turista com token da sala e vínculo do aparelho", async () => {
    const { assertDemoSessionOwnership } = await import("@/lib/core/authorization.server");
    await expect(assertDemoSessionOwnership(db(session, room), {
      sessionId: "s1", demoCode: room.code, demoToken: room.guest_token, clientHash: "guest-device",
    })).resolves.toMatchObject({ session: { id: "s1" }, resolved: { role: "guest" } });
  });

  it("nega token válido quando a sessão pertence ao outro aparelho/papel", async () => {
    const { assertDemoSessionOwnership } = await import("@/lib/core/authorization.server");
    await expect(assertDemoSessionOwnership(db(session, room), {
      sessionId: "s1", demoCode: room.code, demoToken: room.host_token, clientHash: "host-device",
    })).rejects.toMatchObject({ code: "forbidden" });
  });
});
