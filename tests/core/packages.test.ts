import { describe, expect, it } from "vitest";
import {
  estimatedMarginCents,
  estimatedMarginPercent,
  pricePerMinuteCents,
  resolvePackage,
  showcase,
  type MinutePackage,
} from "@/lib/core/packages/packages";
import { listMinutePackages, resolveMinutePackage } from "@/lib/core/packages/packages.server";

function pkg(over: Partial<MinutePackage> = {}): MinutePackage {
  return {
    id: "p1",
    code: "pass_30",
    name: "30 minutos",
    minutes: 30,
    validityHours: 24,
    currency: "BRL",
    amountCents: 1500,
    provider: "efi",
    externalPriceId: null,
    estimatedProviderCostCents: 600,
    featured: false,
    sortOrder: 1,
    active: true,
    ...over,
  };
}

function fakeDb(plans: any[], prices: any[]) {
  const table = (rows: any[]) => {
    const state = { rows: [...rows] };
    const api: any = {
      select: () => api,
      eq: (col: string, val: any) => {
        state.rows = state.rows.filter((r) => r[col] === val);
        return api;
      },
      order: () => Promise.resolve({ data: state.rows }),
      then: (res: any) => Promise.resolve({ data: state.rows }).then(res),
    };
    return api;
  };
  return { from: (t: string) => (t === "plans" ? table(plans) : table(prices)) };
}

describe("pacotes de minutos", () => {
  it("calcula preço por minuto e margem estimada", () => {
    const p = pkg();
    expect(pricePerMinuteCents(p)).toBe(50);
    expect(estimatedMarginCents(p)).toBe(900);
    expect(estimatedMarginPercent(p)).toBe(60);
  });

  it("não inventa margem quando o custo não foi informado", () => {
    const p = pkg({ estimatedProviderCostCents: null });
    expect(estimatedMarginCents(p)).toBeNull();
    expect(estimatedMarginPercent(p)).toBeNull();
  });

  it("vitrine esconde inativos e pacotes sem preço", () => {
    const list = showcase([
      pkg({ code: "a", sortOrder: 2 }),
      pkg({ code: "b", sortOrder: 1 }),
      pkg({ code: "c", active: false }),
      pkg({ code: "d", amountCents: 0 }),
    ]);
    expect(list.map((p) => p.code)).toEqual(["b", "a"]);
  });

  it("o servidor é a autoridade de preço: resolve pelo código", () => {
    const list = [pkg({ code: "pass_30" }), pkg({ code: "pass_100", minutes: 100, amountCents: 4000 })];
    expect(resolvePackage(list, "pass_100")?.amountCents).toBe(4000);
    expect(resolvePackage(list, "inexistente")).toBeNull();
  });

  it("lê pacotes dos planos do tipo passe, com preço da região", async () => {
    const db = fakeDb(
      [
        {
          id: "plan-pass",
          code: "daily_pass",
          name: "Passe Diário",
          kind: "pass",
          duration_hours: 24,
          monthly_minutes: 120,
          sort_order: -1,
          active: true,
          featured: true,
          estimated_provider_cost_cents: 700,
        },
      ],
      [
        {
          plan_id: "plan-pass",
          country: "BR",
          currency: "BRL",
          amount_cents: 2900,
          provider: "efi",
          stripe_price_id: null,
          active: true,
        },
      ],
    );

    const list = await listMinutePackages(db as any, "BR", "BRL");
    expect(list).toHaveLength(1);
    expect(list[0]!.minutes).toBe(120);
    expect(list[0]!.amountCents).toBe(2900);
    expect(list[0]!.featured).toBe(true);

    const resolved = await resolveMinutePackage(db as any, {
      code: "daily_pass",
      priceRegion: "BR",
      currency: "BRL",
    });
    expect(resolved?.validityHours).toBe(24);
  });
});
