import { describe, expect, mock, test } from "bun:test";
import { combineWithAuxiliary, parseAuxiliaryRisk } from "../../src/lib/core/decisions/decision";
import {
  buildJevRequest,
  createJevReferralRiskProvider,
  mapJevResponse,
} from "../../src/lib/core/decisions/jev.server";
import { FEATURE_FLAG_DEFAULTS } from "../../src/lib/core/flags";

// Ledger canônico observado (Jev nunca o chama; só a política após GRANT).
const grants: unknown[] = [];
mock.module("../../src/lib/core/credits/credits.server", () => ({
  grantCredits: async (_db: unknown, g: unknown) => { grants.push(g); return { granted: true }; },
}));
const { rewardReferral } = await import("../../src/lib/core/referrals/rewards.server");

// ---------- fake DB mínimo ----------
type Row = Record<string, any>;
function fakeDb(seed: Record<string, Row[]>) {
  const tables: Record<string, Row[]> = { audit_logs: [], ...seed };
  const get = (r: Row, k: string) => {
    if (k.includes("->>")) { const [a, b] = k.split("->>"); return r[a!]?.[b!]; }
    return r[k];
  };
  function q(table: string) {
    const filters: [string, unknown][] = [];
    let op: "select" | "update" | "insert" = "select";
    let patch: Row = {};
    let head = false;
    const rows = () => (tables[table] ??= []).filter((r) => filters.every(([k, v]) => get(r, k) === v));
    const result = () => {
      if (op === "update") { const m = rows(); m.forEach((r) => Object.assign(r, patch)); return { data: m }; }
      const m = rows();
      return head ? { count: m.length, data: null } : { data: m, count: m.length };
    };
    const b: any = {
      select: (_c?: string, o?: { head?: boolean }) => { if (o?.head) head = true; return b; },
      eq: (k: string, v: unknown) => { filters.push([k, v]); return b; },
      gte: () => b, not: () => b, limit: () => b,
      update: (p: Row) => { op = "update"; patch = p; return b; },
      insert: (r: Row) => { (tables[table] ??= []).push(r); return Promise.resolve({ data: r }); },
      maybeSingle: () => Promise.resolve({ data: rows()[0] ?? null }),
      then: (res: any, rej: any) => Promise.resolve(result()).then(res, rej),
    };
    return b;
  }
  return { tables, from: q };
}

const rules = { qualifyingEvent: "FIRST_PURCHASE", referrerBonusMinutes: 10, referredBonusMinutes: 5, validityHours: 24, maxRewardsPerReferrer: 5 };
const old = new Date(Date.now() - 3_600_000).toISOString();
function seed(flags: Partial<typeof FEATURE_FLAG_DEFAULTS> = {}) {
  return fakeDb({
    referrals: [{ id: "r1", status: "QUALIFIED", referrer_user_id: "a", referred_user_id: "b", created_at: old, qualified_at: new Date().toISOString() }],
    admin_settings: [
      { key: "referral_rules", value: rules },
      { key: "feature_flags", value: { ...FEATURE_FLAG_DEFAULTS, REFERRALS_ENABLED: true, ...flags } },
    ],
    translation_sessions: [], credit_transactions: [], credit_grants: [],
  });
}
const jev = (body: unknown, ok = true) =>
  createJevReferralRiskProvider({ apiKey: "k", fetchImpl: async () => new Response(JSON.stringify(body), { status: ok ? 200 : 503 }) });
const answer = (choice: string, p: number) => ({ answers: { risk: { choice, probabilities: { [choice]: p } } } });

describe("Jev — contrato e política", () => {
  test("flag nasce desligada", () => expect(FEATURE_FLAG_DEFAULTS.JEV_REFERRAL_RISK_ENABLED).toBe(false));
  test("request minimizado: sem IDs/PII, só sinais e agregados", () => {
    const body = JSON.stringify(buildJevRequest({ inputReference: "r1", signals: ["shared_device"], facts: { referrer_total: 3 } }));
    expect(body).not.toContain("r1");
    expect(body).toContain("typesafe/jev-latest");
  });
  test("resposta inválida é rejeitada", () => {
    expect(mapJevResponse({ answers: { risk: { choice: "ALLOW", probabilities: { ALLOW: 1 } } } }, "r1")).toBeNull();
    expect(mapJevResponse({ answers: { risk: { choice: "HIGH", probabilities: { HIGH: 2 } } } }, "r1")).toBeNull();
    expect(mapJevResponse(null, "r1")).toBeNull();
    expect(parseAuxiliaryRisk(mapJevResponse(answer("HIGH", 0.9), "r1"))?.decision).toBe("HIGH");
  });
  test("aux nunca rebaixa; ausente+obrigatório retém; ausente+desligado mantém", () => {
    expect(combineWithAuxiliary("REVIEW", parseAuxiliaryRisk(mapJevResponse(answer("LOW", 1), "r")))).toBe("REVIEW");
    expect(combineWithAuxiliary("GRANT", null, { required: true })).toBe("REVIEW");
    expect(combineWithAuxiliary("GRANT", null)).toBe("GRANT");
  });
});

describe("Jev — fluxo de indicação", () => {
  test("Jev OFF → referral segue política determinística", async () => {
    const db = seed();
    expect((await rewardReferral(db, "r1")).outcome).toBe("GRANT");
  });
  test("Jev ON + LOW → política libera", async () => {
    const db = seed({ JEV_REFERRAL_RISK_ENABLED: true });
    expect((await rewardReferral(db, "r1", jev(answer("LOW", 0.95)))).outcome).toBe("GRANT");
  });
  test("Jev HIGH → retém para revisão, sem bônus nem transação", async () => {
    const db = seed();
    grants.length = 0;
    expect((await rewardReferral(db, "r1", jev(answer("HIGH", 0.9)))).outcome).toBe("REVIEW");
    expect(grants).toHaveLength(0);
    expect(db.tables["referrals"]![0]!.status).toBe("QUALIFIED");
    expect(db.tables["credit_transactions"]).toHaveLength(0);
  });
  test("indisponível / resposta inválida / timeout → HOLD, nunca libera", async () => {
    for (const p of [
      jev({}, false),
      jev({ answers: { risk: { choice: "YES" } } }),
      createJevReferralRiskProvider({ apiKey: "k", fetchImpl: async () => { throw new DOMException("t", "TimeoutError"); } }),
      createJevReferralRiskProvider({ apiKey: "" }),
    ]) {
      const db = seed();
      expect((await rewardReferral(db, "r1", p)).outcome).toBe("REVIEW");
    }
  });
  test("evento duplicado não reexecuta análise", async () => {
    const db = seed();
    let calls = 0;
    const p = createJevReferralRiskProvider({ apiKey: "k", fetchImpl: async () => { calls++; return new Response(JSON.stringify(answer("HIGH", 0.9))); } });
    await rewardReferral(db, "r1", p);
    const again = await rewardReferral(db, "r1", p);
    expect(again.outcome).toBe("REVIEW");
    expect(calls).toBe(1);
  });
});
