import { describe, expect, it } from "vitest";
import {
  CREDIT_TRANSACTION_TYPES,
  creditIdempotencyKey,
  isCreditTransactionType,
  isInflow,
  signedSeconds,
  transactionTypeForGrantSource,
} from "@/lib/core/credits/ledger";
import { grantCredits, consumeSeconds, recordCreditTransaction } from "@/lib/core/credits/credits.server";

/** Cliente de banco falso, suficiente para exercitar as regras do ledger. */
function fakeDb() {
  const tables: Record<string, any[]> = {
    credit_grants: [],
    credit_usage: [],
    credit_transactions: [],
  };
  const uniqueKeys = new Set<string>();

  const builder = (table: string) => {
    const filters: Array<[string, unknown]> = [];
    const api: any = {
      select: () => api,
      order: () => api,
      is: (c: string, v: unknown) => (filters.push([c, v]), api),
      eq: (c: string, v: unknown) => (filters.push([c, v]), api),
      // Consultas em lista são aguardadas diretamente (sem maybeSingle).
      then: (resolve: (v: any) => void) => {
        const rows = tables[table]!.filter((r) => filters.every(([c, v]) => r[c] === v));
        resolve({ data: rows, error: null });
      },
      maybeSingle: async () => {
        const row = tables[table]!.find((r) => filters.every(([c, v]) => r[c] === v));
        return { data: row ?? null, error: null };
      },
      insert: (row: any) => {
        if (table === "credit_transactions") {
          if (uniqueKeys.has(row.idempotency_key)) {
            const dup = { data: null, error: { message: "duplicate" } };
            return Object.assign(Promise.resolve(dup), {
              select: () => ({ single: async () => dup }),
            });
          }
          uniqueKeys.add(row.idempotency_key);
        }
        const stored = { id: `${table}-${tables[table]!.length + 1}`, ...row };
        tables[table]!.push(stored);
        const ok = { data: stored, error: null };
        return Object.assign(Promise.resolve(ok), {
          select: () => ({ single: async () => ok }),
        });
      },
      update: (patch: any) => ({
        eq: async (c: string, v: unknown) => {
          for (const row of tables[table]!) if (row[c] === v) Object.assign(row, patch);
          return { data: null, error: null };
        },
      }),
    };
    return api;
  };

  return { from: (t: string) => builder(t), tables };
}

describe("contratos do ledger de créditos", () => {
  it("tem conjunto fechado de tipos", () => {
    expect(CREDIT_TRANSACTION_TYPES).toHaveLength(9);
    expect(isCreditTransactionType("PURCHASE")).toBe(true);
    expect(isCreditTransactionType("QUALQUER_COISA")).toBe(false);
  });

  it("deriva o sinal do tipo, não do cliente", () => {
    expect(signedSeconds("PURCHASE", 600)).toBe(600);
    expect(signedSeconds("PURCHASE", -600)).toBe(600);
    expect(signedSeconds("USAGE", 600)).toBe(-600);
    expect(signedSeconds("REVERSAL", 600)).toBe(-600);
    expect(signedSeconds("ADJUSTMENT", -30)).toBe(-30);
  });

  it("classifica entradas de minutos", () => {
    expect(isInflow("REFERRAL_BONUS")).toBe(true);
    expect(isInflow("USAGE")).toBe(false);
  });

  it("mapeia origem da concessão para o tipo do lançamento", () => {
    expect(transactionTypeForGrantSource("purchase")).toBe("PURCHASE");
    expect(transactionTypeForGrantSource("referral")).toBe("REFERRAL_BONUS");
    expect(transactionTypeForGrantSource("promotion")).toBe("PROMOTION_BONUS");
    expect(transactionTypeForGrantSource("admin")).toBe("MANUAL_GRANT");
  });

  it("gera chave idempotente estável", () => {
    const a = creditIdempotencyKey("PURCHASE", { referenceType: "order", referenceId: "o1" }, "g1");
    const b = creditIdempotencyKey("PURCHASE", { referenceType: "order", referenceId: "o1" }, "g1");
    expect(a).toBe(b);
  });
});

describe("livro-caixa em operação", () => {
  it("registra a compra como entrada com origem no pedido", async () => {
    const db = fakeDb();
    const result = await grantCredits(db, {
      userId: "u1",
      merchantId: null,
      orderId: "order-1",
      minutes: 30,
      validityHours: 24,
      offlineAllowed: false,
    });
    expect(result.granted).toBe(true);

    const [tx] = db.tables["credit_transactions"]!;
    expect(tx.type).toBe("PURCHASE");
    expect(tx.seconds).toBe(1800);
    expect(tx.reference_type).toBe("order");
    expect(tx.reference_id).toBe("order-1");
  });

  it("não lança o mesmo movimento duas vezes", async () => {
    const db = fakeDb();
    const input = {
      userId: "u1",
      merchantId: null,
      type: "REFERRAL_BONUS" as const,
      seconds: 600,
      referenceType: "referral" as const,
      referenceId: "ref-1",
    };
    expect((await recordCreditTransaction(db, input)).recorded).toBe(true);
    expect((await recordCreditTransaction(db, input)).recorded).toBe(false);
    expect(db.tables["credit_transactions"]).toHaveLength(1);
  });

  it("registra o consumo como saída ligada à sessão", async () => {
    const db = fakeDb();
    await grantCredits(db, {
      userId: "u1",
      merchantId: null,
      orderId: "order-1",
      minutes: 10,
      validityHours: 24,
      offlineAllowed: false,
    });
    await consumeSeconds(db, { userId: "u1", merchantId: null, seconds: 120, sessionId: "s1" });

    const usage = db.tables["credit_transactions"]!.find((t) => t.type === "USAGE");
    expect(usage.seconds).toBe(-120);
    expect(usage.reference_type).toBe("session");
    expect(usage.reference_id).toBe("s1");
  });

  it("não debita duas vezes a mesma sessão", async () => {
    const db = fakeDb();
    await grantCredits(db, {
      userId: "u1",
      merchantId: null,
      orderId: "order-1",
      minutes: 10,
      validityHours: 24,
      offlineAllowed: false,
    });
    await consumeSeconds(db, { userId: "u1", merchantId: null, seconds: 120, sessionId: "s1" });
    const second = await consumeSeconds(db, {
      userId: "u1",
      merchantId: null,
      seconds: 120,
      sessionId: "s1",
    });
    expect(second.debited).toBe(0);
    expect(db.tables["credit_transactions"]!.filter((t) => t.type === "USAGE")).toHaveLength(1);
  });

  it("cobra por mensagem traduzida: um USAGE por áudio, nunca duplicado", async () => {
    const db = fakeDb();
    await grantCredits(db, {
      userId: "u1",
      merchantId: null,
      orderId: "order-1",
      minutes: 10,
      validityHours: 24,
      offlineAllowed: false,
    });
    const base = { userId: "u1", merchantId: null, sessionId: "s1" };
    await consumeSeconds(db, { ...base, seconds: 8, utteranceId: "a1" });
    await consumeSeconds(db, { ...base, seconds: 5, utteranceId: "a2" });
    const dup = await consumeSeconds(db, { ...base, seconds: 8, utteranceId: "a1" });
    expect(dup.debited).toBe(0);
    const usages = db.tables["credit_transactions"]!.filter((t) => t.type === "USAGE");
    expect(usages).toHaveLength(2);
    expect(usages.every((u) => u.reference_type === "utterance")).toBe(true);
    expect(usages.reduce((a, u) => a + u.seconds, 0)).toBe(-13);
  });

  it("carteira da pessoa e do estabelecimento usam o mesmo livro-caixa", async () => {
    const db = fakeDb();
    await grantCredits(db, {
      userId: "u1",
      merchantId: null,
      orderId: "order-user",
      minutes: 10,
      validityHours: 24,
      offlineAllowed: false,
    });
    await grantCredits(db, {
      userId: "u1",
      merchantId: "m1",
      orderId: "order-merchant",
      minutes: 20,
      validityHours: 24,
      offlineAllowed: false,
    });
    const rows = db.tables["credit_transactions"]!;
    expect(rows).toHaveLength(2);
    expect(rows.filter((r) => r.merchant_id === "m1")).toHaveLength(1);
  });
});
