import { describe, expect, it } from "vitest";
import { isValidEmergencyToken, sanitizeEmergencyInput, toPublicEmergency } from "@/lib/core/emergency/profile";

describe("ficha de emergência", () => {
  it("ficha desativada não revela nada publicamente", () => {
    const rec = sanitizeEmergencyInput({ enabled: false, native_language: "en-US", values: { allergies: "penicilina" } });
    expect(toPublicEmergency(rec)).toBeNull();
  });
  it("ficha ativada mostra os dados", () => {
    const rec = sanitizeEmergencyInput({ enabled: true, native_language: "en-US", values: { allergies: "penicilina" } });
    expect(toPublicEmergency(rec)?.allergies).toBe("penicilina");
  });
  it("rejeita tipo sanguíneo e telefone inválidos", () => {
    const rec = sanitizeEmergencyInput({ enabled: true, native_language: "pt-BR", values: { blood_type: "X", contact_phone: "<script>" } });
    expect(rec.blood_type).toBeNull();
    expect(rec.contact_phone).toBeNull();
  });
  it("token público exige formato aleatório (não aceita id de usuário)", () => {
    expect(isValidEmergencyToken("123e4567-e89b-12d3-a456-426614174000")).toBe(false);
    expect(isValidEmergencyToken("a".repeat(36))).toBe(true);
  });
});
