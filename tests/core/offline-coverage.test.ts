import { describe, expect, test } from "bun:test";
import { computeCoverageEnd, packageOfflineDays, remainingCoverageDays } from "../../src/lib/core/offline/coverage";

const d = (s: string) => new Date(`2026-10-${s}T00:00:00Z`);
describe("cobertura offline", () => {
  test("100 minutos = 7 dias; 250 e 500 = 15 dias", () => {
    expect(packageOfflineDays(100)).toBe(7);
    expect(packageOfflineDays(250)).toBe(15);
    expect(packageOfflineDays(500)).toBe(15);
    expect(packageOfflineDays(0)).toBe(0);
  });
  test("indicação soma +10 dias ao período vigente", () => {
    const end = computeCoverageEnd([
      { days: 7, createdAt: d("01").toISOString() },
      { days: 10, createdAt: d("02").toISOString() },
    ]);
    expect(end?.toISOString()).toBe(d("18").toISOString());
  });
  test("saldo nunca passa de 45 dias", () => {
    const at = d("01").toISOString();
    const end = computeCoverageEnd([15, 10, 10, 10, 10].map((days) => ({ days, createdAt: at })));
    expect(remainingCoverageDays(end, d("01"))).toBe(45);
  });
  test("expirado volta a contar da nova concessão", () => {
    const end = computeCoverageEnd([
      { days: 7, createdAt: d("01").toISOString() },
      { days: 3, createdAt: d("20").toISOString() },
    ]);
    expect(end?.toISOString()).toBe(d("23").toISOString());
    expect(remainingCoverageDays(end, d("25"))).toBe(0);
  });
});
