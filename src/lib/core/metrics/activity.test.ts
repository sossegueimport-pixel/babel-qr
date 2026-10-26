import { describe, expect, test } from "bun:test";
import { normalizeCountry, summarizeActivity } from "./activity";

describe("activity metrics", () => {
  test("país inválido vira desconhecido", () => {
    expect(normalizeCountry("br")).toBe("BR");
    expect(normalizeCountry("T1")).toBe("XX");
    expect(normalizeCountry("1.2.3.4")).toBe("XX");
    expect(normalizeCountry(null)).toBe("XX");
  });

  test("agrega por dia, país e par de idiomas sem direção", () => {
    const now = new Date("2026-10-26T12:00:00Z");
    const s = summarizeActivity(
      [
        { kind: "demo_start", country: "BR", from_language: "pt-BR", to_language: "en-US", action: null, created_at: "2026-10-26T10:00:00Z" },
        { kind: "qr_session", country: "US", from_language: "en-US", to_language: "pt-BR", action: null, created_at: "2026-10-25T10:00:00Z" },
        { kind: "listing_click", country: "US", from_language: null, to_language: null, action: "whatsapp", created_at: "2026-10-26T10:00:00Z" },
      ],
      2,
      now,
    );
    expect(s.daily).toEqual([
      { date: "2026-10-25", demo_start: 0, qr_session: 1, pocket_turn: 0, listing_click: 0 },
      { date: "2026-10-26", demo_start: 1, qr_session: 0, pocket_turn: 0, listing_click: 1 },
    ]);
    expect(s.pairs).toEqual([{ pair: "en-US ↔ pt-BR", count: 2 }]);
    expect(s.countries.find((c) => c.country === "US")?.count).toBe(1);
    expect(s.clicks).toEqual([{ action: "whatsapp", count: 1 }]);
  });
});
