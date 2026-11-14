import { beforeEach, describe, expect, it } from "vitest";
import { assertTranslationAccess } from "../../src/lib/core/authorization.server";
import { rateLimiter, RATE_LIMITS } from "../../src/lib/core/rate-limit";
import { AppError } from "../../src/lib/core/errors";

/**
 * Teste crítico da Fase 02A: nenhum caminho pode emitir token Azure sem passar
 * por AUTH + OWNERSHIP + ENTITLEMENT + FLAG + CRÉDITO + RATE LIMIT.
 */

const USER_A = "11111111-1111-1111-1111-111111111111";
const USER_B = "22222222-2222-2222-2222-222222222222";
const MERCHANT_A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const SESSION_B = "session-b-0000000001";

interface Fixture {
  session: Record<string, unknown> | null;
  ownerUserId: string | null;
  translationEnabled: boolean;
  paidAt: string | null;
  grants: Array<Record<string, unknown>>;
  member?: { merchant_id: string; user_id: string; role: string };
}

function makeDb(fixture: Fixture) {
  const query = (table: string) => {
    const filters: Record<string, unknown> = {};
    const builder: any = {
      select: () => builder,
      eq: (col: string, value: unknown) => {
        filters[col] = value;
        return builder;
      },
      is: () => builder,
      order: () => builder,
      limit: () => builder,
      maybeSingle: async () => ({ data: resolve(table, filters), error: null }),
      then: (onOk: (r: any) => unknown) =>
        Promise.resolve({ data: resolveList(table), error: null }).then(onOk),
    };
    return builder;
  };

  const resolve = (table: string, filters: Record<string, unknown>) => {
    switch (table) {
      case "translation_sessions":
        return fixture.session;
      case "merchants":
        return fixture.ownerUserId && filters["owner_user_id"] === fixture.ownerUserId
          ? { id: MERCHANT_A, owner_user_id: fixture.ownerUserId }
          : null;
      case "merchant_members":
        return fixture.member && filters["user_id"] === fixture.member.user_id &&
          (!filters["merchant_id"] || filters["merchant_id"] === fixture.member.merchant_id)
          ? { id: "member-1", ...fixture.member } : null;
      case "merchant_subscriptions":
        return null;
      case "payments":
        return fixture.paidAt ? { kind: "pass", status: "paid", paid_at: fixture.paidAt } : null;
      case "plans":
        return { code: "day", kind: "pass", duration_hours: 24 };
      case "admin_settings":
        return {
          value: {
            TRANSLATION_ENABLED: fixture.translationEnabled,
            DEMO_ENABLED: true,
            OFFLINE_ENABLED: false,
          },
        };
      default:
        return null;
    }
  };

  const resolveList = (table: string) => (table === "credit_grants" ? fixture.grants : []);

  return { from: (table: string) => query(table) };
}

function baseFixture(overrides: Partial<Fixture> = {}): Fixture {
  const now = Date.now();
  return {
    session: {
      id: SESSION_B,
      status: "active",
      merchant_id: MERCHANT_A,
      attendant_user_id: null,
      user_id: USER_A,
    },
    ownerUserId: USER_A,
    translationEnabled: true,
    paidAt: new Date(now - 3600_000).toISOString(),
    grants: [
      {
        id: "grant-1",
        minutes: 60,
        seconds_used: 0,
        valid_from: new Date(now - 3600_000).toISOString(),
        valid_until: new Date(now + 3600_000).toISOString(),
        offline_allowed: false,
        source: "purchase",
      },
    ],
    ...overrides,
  };
}

async function attempt(fixture: Fixture, userId = USER_A) {
  return assertTranslationAccess(makeDb(fixture) as any, userId, SESSION_B);
}

describe("getAzureToken — raiz única de autorização", () => {
  beforeEach(() => rateLimiter.reset());

  it("permite somente quando todos os portões passam", async () => {
    const result = await attempt(baseFixture());
    expect(result.merchantId).toBe(MERCHANT_A);
  });

  it("nega quando a sessão não existe (usuário autenticado sem sessão válida)", async () => {
    await expect(attempt(baseFixture({ session: null }))).rejects.toBeInstanceOf(AppError);
  });

  it("revokes access when an assigned attendant loses merchant membership", async () => {
    const fixture = baseFixture({ member: { merchant_id: MERCHANT_A, user_id: USER_B, role: "attendant" } });
    fixture.session!.attendant_user_id = USER_B;
    await expect(attempt(fixture, USER_B)).resolves.toMatchObject({ merchantId: MERCHANT_A });
    fixture.member = undefined;
    await expect(attempt(fixture, USER_B)).rejects.toMatchObject({ code: "forbidden" });
  });

  it("denies a stale assignment even when the user has a personal wallet", async () => {
    const fixture = baseFixture({ ownerUserId: null });
    fixture.session!.attendant_user_id = USER_B;
    // A second session identity cannot override revoked team authorization.
    fixture.session!.user_id = USER_B;
    await expect(attempt(fixture, USER_B)).rejects.toMatchObject({ code: "forbidden" });
  });

  it("membership of a different merchant does not authorize the old assignment", async () => {
    const fixture = baseFixture({ member: { merchant_id: "another-merchant", user_id: USER_B, role: "attendant" } });
    fixture.session!.attendant_user_id = USER_B;
    await expect(attempt(fixture, USER_B)).rejects.toMatchObject({ code: "forbidden" });
  });

  it("nega quando a sessão não está ativa", async () => {
    const fixture = baseFixture();
    (fixture.session as any).status = "ended";
    await expect(attempt(fixture)).rejects.toBeInstanceOf(AppError);
  });

  it("CRÍTICO: usuário A com sessionId do usuário B é negado e nenhum token é emitido", async () => {
    const fixture = baseFixture({ ownerUserId: USER_B });
    (fixture.session as any).user_id = USER_B;
    (fixture.session as any).merchant_id = MERCHANT_A;
    await expect(attempt(fixture, USER_A)).rejects.toMatchObject({ code: "forbidden" });
  });

  it("nega sem direito de uso: nenhum pagamento e nenhum crédito válido", async () => {
    await expect(
      attempt(baseFixture({ paidAt: null, grants: [] })),
    ).rejects.toMatchObject({ code: "forbidden" });
  });


  it("nega com TRANSLATION_ENABLED=false, mesmo com DEMO_ENABLED=true", async () => {
    await expect(attempt(baseFixture({ translationEnabled: false }))).rejects.toBeInstanceOf(
      AppError,
    );
  });

  it("nega sem saldo de créditos", async () => {
    await expect(attempt(baseFixture({ grants: [] }))).rejects.toBeInstanceOf(AppError);
  });

  it("nega quando o rate limit de translation.token é excedido", async () => {
    const fixture = baseFixture();
    for (let i = 0; i < RATE_LIMITS["translation.token"].limit; i += 1) {
      await attempt(fixture);
    }
    await expect(attempt(fixture)).rejects.toMatchObject({ code: "rate_limited" });
  });
});
