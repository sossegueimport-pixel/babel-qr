import { describe, expect, test } from "bun:test";
import { computeCoverageEnd, computeUsageDays, packageOfflineDays, remainingCoverageDays } from "../../src/lib/core/offline/coverage";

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

describe("diárias de uso", () => {
  const g = (days: number, s: string) => ({ days, createdAt: d(s).toISOString() });
  test("sem conversa offline nenhuma diária é descontada", () => {
    expect(computeUsageDays([g(7, "01")], [], d("26")).availableDays).toBe(7);
  });
  test("dias com conversa descontam 1 cada; dias sem uso não", () => {
    const b = computeUsageDays([g(7, "01")], ["2026-10-02", "2026-10-06"], d("26"));
    expect(b.usedDays).toBe(2);
    expect(b.availableDays).toBe(5);
  });
  test("várias conversas no mesmo dia = 1 diária", () => {
    const b = computeUsageDays([g(7, "01")], ["2026-10-26", "2026-10-26"], new Date("2026-10-26T15:00:00Z"));
    expect(b.availableDays).toBe(6);
    expect(b.usedToday).toBe(true);
  });
  test("concessão vale 12 meses", () => {
    expect(computeUsageDays([g(7, "01")], [], new Date("2027-10-02T00:00:00Z")).availableDays).toBe(0);
    expect(computeUsageDays([g(7, "01")], [], new Date("2027-09-30T00:00:00Z")).availableDays).toBe(7);
  });
});
