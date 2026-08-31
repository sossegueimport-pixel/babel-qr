import { describe, expect, it } from "vitest";
import {
  assertQrPayloadIsSafe,
  generateQrCode,
  grantsAdministrativeAccess,
  resolveQr,
  type QrDescriptor,
} from "@/lib/core/qr";

const base: QrDescriptor = {
  type: "merchant",
  code: "ABCDEFGHJK",
  organizationId: "org-a",
  active: true,
};

describe("QRCodeService — identificador", () => {
  it("gera identificador opaco, aleatório e sem caracteres ambíguos", () => {
    const codes = new Set(Array.from({ length: 200 }, () => generateQrCode()));
    expect(codes.size).toBe(200);
    for (const c of codes) expect(c).toMatch(/^[A-HJ-NP-Z2-9]{10}$/);
  });

  it("rejeita payload com dado sensível", () => {
    expect(() => assertQrPayloadIsSafe("https://x/q/ABCDEFGHJK")).not.toThrow();
    expect(() => assertQrPayloadIsSafe("cpf 123.456.789-00")).toThrow();
    expect(() => assertQrPayloadIsSafe("turista@email.com")).toThrow();
    expect(() => assertQrPayloadIsSafe("sk_live_abc123")).toThrow();
    expect(() => assertQrPayloadIsSafe("api_key=xyz")).toThrow();
  });

  it("nenhum tipo de QR concede privilégio administrativo", () => {
    for (const t of ["merchant", "tourist", "station", "location", "vehicle", "event"] as const) {
      expect(grantsAdministrativeAccess(t)).toBe(false);
    }
  });
});

describe("QRCodeService — expiração e replay", () => {
  const now = new Date("2026-01-01T12:00:00Z");

  it("resolve QR permanente válido", () => {
    expect(resolveQr(base, now)).toMatchObject({ ok: true });
  });

  it("QR inexistente ou inativo não abre sessão", () => {
    expect(resolveQr(null, now)).toMatchObject({ ok: false, reason: "not_found" });
    expect(resolveQr({ ...base, active: false }, now)).toMatchObject({ ok: false, reason: "inactive" });
  });

  it("QR temporário expirado não inicia nova sessão", () => {
    const expired = { ...base, type: "tourist" as const, expiresAt: "2026-01-01T11:59:00Z" };
    expect(resolveQr(expired, now)).toMatchObject({ ok: false, reason: "expired" });
  });

  it("QR temporário respeita limite de usos (anti-replay)", () => {
    const q = { ...base, type: "tourist" as const, maxUses: 1, uses: 1 };
    expect(resolveQr(q, now)).toMatchObject({ ok: false, reason: "exhausted" });
    expect(resolveQr({ ...q, uses: 0 }, now)).toMatchObject({ ok: true });
  });
});
