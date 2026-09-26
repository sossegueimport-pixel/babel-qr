import { describe, expect, it, vi } from "vitest";
import { listFeatureFlags, readFeatureFlags, setFeatureFlag } from "@/lib/core/flags.server";
import { translationAvailable } from "@/lib/core/flags";

const ADMIN = "admin-1";
const USER = "user-1";

function makeDb(opts: { admins?: string[]; stored?: unknown } = {}) {
  const admins = opts.admins ?? [ADMIN];
  const state: { value: any } = { value: opts.stored ?? null };
  const upserts: any[] = [];
  const audits: any[] = [];

  const query = (table: string) => {
    const q: any = {
      _filters: {} as Record<string, unknown>,
      select: () => q,
      eq: (col: string, val: unknown) => {
        q._filters[col] = val;
        return q;
      },
      maybeSingle: async () => {
        if (table === "user_roles") {
          return { data: admins.includes(String(q._filters["user_id"])) ? { role: "admin" } : null };
        }
        if (table === "admin_settings") {
          return { data: state.value === null ? null : { value: state.value } };
        }
        return { data: null };
      },
      upsert: async (row: any) => {
        upserts.push(row);
        state.value = row.value;
        return { error: null };
      },
      insert: async (row: any) => {
        audits.push(row);
        return { error: null };
      },
    };
    return q;
  };

  return { db: { from: (t: string) => query(t) }, upserts, audits, state };
}

describe("Fase 02D — painel de feature flags", () => {
  it("administrador consegue consultar as flags", async () => {
    const { db } = makeDb();
    const result = await listFeatureFlags(db, ADMIN);
    expect(result.flags).toEqual({
      TRANSLATION_ENABLED: false,
      DEMO_ENABLED: true,
      OFFLINE_ENABLED: false,
      PAYMENTS_ENABLED: false,
      REAL_PAYMENTS_ENABLED: false,
      REFERRALS_ENABLED: false,
      JEV_REFERRAL_RISK_ENABLED: false,
      AUTO_MARGIN_ENABLED: false,
    });
    expect(result.available).toContain("TRANSLATION_ENABLED");
  });

  it("usuário não autenticado não consulta nem altera", async () => {
    const { db } = makeDb();
    await expect(listFeatureFlags(db, null)).rejects.toMatchObject({ code: "unauthorized" });
    await expect(
      setFeatureFlag(db, { userId: null, flag: "DEMO_ENABLED", value: false }),
    ).rejects.toMatchObject({ code: "unauthorized" });
  });

  it("usuário sem papel administrativo não altera", async () => {
    const { db, upserts } = makeDb();
    await expect(
      setFeatureFlag(db, { userId: USER, flag: "DEMO_ENABLED", value: false }),
    ).rejects.toMatchObject({ code: "forbidden" });
    expect(upserts).toHaveLength(0);
  });

  it("administrador altera uma flag e o restante permanece intacto", async () => {
    const { db, upserts } = makeDb();
    const result = await setFeatureFlag(db, {
      userId: ADMIN,
      flag: "OFFLINE_ENABLED",
      value: true,
    });
    expect(result.previous).toBe(false);
    expect(result.next).toBe(true);
    expect(result.flags).toEqual({
      TRANSLATION_ENABLED: false,
      DEMO_ENABLED: true,
      OFFLINE_ENABLED: true,
      PAYMENTS_ENABLED: false,
      REAL_PAYMENTS_ENABLED: false,
      REFERRALS_ENABLED: false,
      JEV_REFERRAL_RISK_ENABLED: false,
      AUTO_MARGIN_ENABLED: false,
    });
    expect(upserts[0].key).toBe("feature_flags");
    expect(await readFeatureFlags(db)).toMatchObject({ OFFLINE_ENABLED: true });
  });

  it("flag inexistente é rejeitada", async () => {
    const { db, upserts } = makeDb();
    await expect(
      setFeatureFlag(db, { userId: ADMIN, flag: "SUPER_ADMIN", value: true }),
    ).rejects.toMatchObject({ code: "invalid_input" });
    expect(upserts).toHaveLength(0);
  });

  it("valor inválido é rejeitado (sem mass assignment)", async () => {
    const { db, upserts } = makeDb();
    await expect(
      setFeatureFlag(db, { userId: ADMIN, flag: "DEMO_ENABLED", value: "true" }),
    ).rejects.toMatchObject({ code: "invalid_input" });
    await expect(
      setFeatureFlag(db, {
        userId: ADMIN,
        flag: { TRANSLATION_ENABLED: true } as unknown,
        value: true,
      }),
    ).rejects.toMatchObject({ code: "invalid_input" });
    expect(upserts).toHaveLength(0);
  });

  it("DEMO_ENABLED=true não contorna TRANSLATION_ENABLED=false", async () => {
    const { db } = makeDb();
    await setFeatureFlag(db, { userId: ADMIN, flag: "DEMO_ENABLED", value: true });
    const flags = await readFeatureFlags(db);
    expect(flags.TRANSLATION_ENABLED).toBe(false);
    expect(translationAvailable(flags, { demo: true })).toBe(false);
    expect(translationAvailable(flags)).toBe(false);
  });

  it("alteração gera auditoria com administrador, flag, valor anterior e novo", async () => {
    const { db, audits } = makeDb();
    await setFeatureFlag(db, { userId: ADMIN, flag: "TRANSLATION_ENABLED", value: true });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({
      actor_user_id: ADMIN,
      action: "FEATURE_FLAG_CHANGED",
      metadata: { flag: "TRANSLATION_ENABLED", previous: false, next: true },
    });
  });

  it("nenhuma credencial ou segredo aparece na resposta ou no log", async () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { db, audits } = makeDb();
    const result = await setFeatureFlag(db, {
      userId: ADMIN,
      flag: "DEMO_ENABLED",
      value: false,
    });
    const dump = JSON.stringify({ result, audits, logs: spy.mock.calls });
    spy.mockRestore();
    expect(dump).not.toMatch(/secret|token|password|authorization|sb_secret|apikey/i);
  });
});
