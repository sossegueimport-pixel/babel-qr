/**
 * Canal (Establishment → Point → Canal → atendimento).
 * A sala nunca pode juntar dois atendimentos diferentes do mesmo ponto.
 */
import { describe, expect, test } from "bun:test";
import { deriveRoomKey } from "../../src/lib/conversation.functions";

const point = { id: "s1", merchant_id: "m1" };

describe("Sala por canal e por atendimento", () => {
  test("sem canal, o ponto tem um canal padrão", () => {
    expect(deriveRoomKey(point)).toBe("point:merchant:m1:ch:default");
  });

  test("canais diferentes do mesmo ponto nunca se misturam", () => {
    const recepcao = deriveRoomKey({ ...point, location_id: "loc-recepcao" });
    const restaurante = deriveRoomKey({ ...point, location_id: "loc-restaurante" });
    expect(recepcao).not.toBe(restaurante);
  });

  test("dois turistas no mesmo canal têm atendimentos separados", () => {
    const a = deriveRoomKey({ id: "s1", merchant_id: "m1", location_id: "l1", support_request_id: "r1" });
    const b = deriveRoomKey({ id: "s2", merchant_id: "m1", location_id: "l1", support_request_id: "r2" });
    expect(a).not.toBe(b);
    expect(a).toContain(":ch:l1:att:r1");
  });

  test("as duas pontas do mesmo atendimento compartilham a mesma sala", () => {
    const turista = deriveRoomKey({ id: "s9", merchant_id: "m1", location_id: "l1", support_request_id: "r7" });
    const atendente = deriveRoomKey({ id: "s9", merchant_id: "m1", location_id: "l1", support_request_id: "r7" });
    expect(turista).toBe(atendente);
  });

  test("sessão sem estabelecimento fica isolada por sessão", () => {
    expect(deriveRoomKey({ id: "s5" })).toBe("session:s5");
  });
});
