import { describe, expect, it } from "vitest";
import { billableSecondsFor, parseInterpretation } from "@/lib/core/communication/pocket";

describe("intérprete de bolso", () => {
  it("cobra segundos reais de fala, arredondando para cima", () => {
    expect(billableSecondsFor(2100)).toBe(3);
    expect(billableSecondsFor(0)).toBe(0);
  });
  it("nunca cobra mais que 30 s por fala", () => {
    expect(billableSecondsFor(120_000)).toBe(30);
  });
  it("reconhece frase incompleta (pausa no meio)", () => {
    expect(parseInterpretation('{"speaker":"b","complete":false,"original":"I need","translated":"Eu preciso"}')?.complete).toBe(false);
  });
  it("resposta inválida do modelo não vira tradução", () => {
    expect(parseInterpretation("desculpe, não entendi")).toBeNull();
  });
});
