/**
 * Regra de ouro: sem duas pontas online e disponíveis, não existe ligação.
 * Estes testes cobrem os cenários 1–8 do complemento à instrução-mestra.
 */
import { describe, expect, test } from "bun:test";
import {
  connectionFor,
  electCallee,
  eligibleCounterparts,
  pointReadiness,
  type Participant,
} from "@/lib/core/conversation/eligibility";

const NOW = new Date("2026-01-01T12:00:00Z");
const secondsAgo = (s: number) => new Date(NOW.getTime() - s * 1000).toISOString();

const p = (o: Partial<Participant> & { identity: string }): Participant => ({
  role: "guest",
  party: "tourist",
  displayName: null,
  availability: "AVAILABLE",
  lastSeenAt: secondsAgo(1),
  ...o,
});

const A = p({ identity: "A", party: "tourist" });

describe("Teste 1 — somente A conectado", () => {
  test("conversa fica em espera: não há contraponta nenhuma", () => {
    const r = pointReadiness([A], "A", NOW);
    expect(r.counterpartPresent).toBe(false);
    expect(r.counterpartAvailable).toBe(false);
    expect(r.canStartCall).toBe(false);
    expect(r.waiting).toBe("no_counterpart");
  });

  test("não existe destinatário para eleger", () => {
    expect(electCallee([A], "A", [], NOW)).toBeNull();
  });
});

describe("Teste 2 — B entra", () => {
  test("duas pontas conectadas habilitam a AÇÃO, nunca uma chamada automática", () => {
    const r = pointReadiness([A, p({ identity: "B", party: "merchant" })], "A", NOW);
    expect(r.counterpartPresent).toBe(true);
    expect(r.counterpartAvailable).toBe(true);
    expect(r.canStartCall).toBe(true);
    expect(r.waiting).toBe("none");
  });
});

describe("Teste 3 e 4 — qualquer uma das pontas inicia", () => {
  const B = p({ identity: "B", party: "merchant" });

  test("A → B elege B", () => {
    expect(electCallee([A, B], "A", [], NOW)?.identity).toBe("B");
  });

  test("B → A elege A (caller/callee são papéis da conversa atual)", () => {
    expect(electCallee([A, B], "B", [], NOW)?.identity).toBe("A");
  });
});

describe("Teste 5 — B ocupado", () => {
  test("ONLINE não vira AVAILABLE: sem destinatário, só espera", () => {
    const B = p({ identity: "B", party: "merchant", availability: "BUSY" });
    const r = pointReadiness([A, B], "A", NOW);
    expect(r.counterpartPresent).toBe(true);
    expect(r.counterpartAvailable).toBe(false);
    expect(r.canStartCall).toBe(false);
    expect(r.waiting).toBe("no_availability");
    expect(electCallee([A, B], "A", [], NOW)).toBeNull();
  });

  test("PAUSADO/ausente também não recebe chamada", () => {
    const B = p({ identity: "B", party: "merchant", availability: "AWAY" });
    expect(electCallee([A, B], "A", [], NOW)).toBeNull();
  });
});

describe("Teste 6 — B offline", () => {
  test("presença vencida deixa de contar como conectado", () => {
    const B = p({ identity: "B", party: "merchant", lastSeenAt: secondsAgo(600) });
    expect(connectionFor(B.lastSeenAt, NOW)).toBe("OFFLINE");
    const r = pointReadiness([A, B], "A", NOW);
    expect(r.counterpartPresent).toBe(false);
    expect(r.canStartCall).toBe(false);
    expect(electCallee([A, B], "A", [], NOW)).toBeNull();
  });

  test("silêncio curto é reconexão, não desconexão — mas ainda não é elegível", () => {
    const B = p({ identity: "B", party: "merchant", lastSeenAt: secondsAgo(35) });
    expect(connectionFor(B.lastSeenAt, NOW)).toBe("RECONNECTING");
    const r = pointReadiness([A, B], "A", NOW);
    expect(r.counterpartPresent).toBe(true);
    expect(r.counterpartAvailable).toBe(false);
  });
});

describe("Teste 7 — encerrou e chama de novo", () => {
  test("a presença sobrevive ao fim da conversa e qualquer lado pode chamar", () => {
    const B = p({ identity: "B", party: "merchant" });
    // Depois de ENDED nada muda no ponto: os dois continuam conectados.
    expect(pointReadiness([A, B], "A", NOW).canStartCall).toBe(true);
    expect(pointReadiness([A, B], "B", NOW).canStartCall).toBe(true);
  });
});

describe("Teste 8 — três participantes", () => {
  const B = p({ identity: "B", party: "merchant", lastSeenAt: secondsAgo(2) });
  const C = p({ identity: "C", party: "merchant", lastSeenAt: secondsAgo(5) });

  test("todos elegíveis entram na lista de candidatos", () => {
    expect(eligibleCounterparts([A, B, C], "A", NOW).map((x) => x.identity)).toEqual(["C", "B"]);
  });

  test("um único destinatário é eleito", () => {
    const elected = electCallee([A, B, C], "A", [], NOW);
    expect(["B", "C"]).toContain(elected?.identity);
  });

  test("o ranking do dispatcher tem prioridade sobre a ordem natural", () => {
    expect(electCallee([A, B, C], "A", ["B"], NOW)?.identity).toBe("B");
  });

  test("o ranking nunca ressuscita quem está inelegível", () => {
    const busyB = p({ identity: "B", party: "merchant", availability: "BUSY" });
    expect(electCallee([A, busyB, C], "A", ["B"], NOW)?.identity).toBe("C");
  });
});
