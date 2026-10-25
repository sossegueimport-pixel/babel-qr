import { describe, expect, it } from "bun:test";
import { isListingVisible, listingBalanceState, listingLang } from "../../src/lib/directory/visibility";

describe("vitrine — visibilidade por saldo", () => {
  it("10 minutos ou menos retira da vitrine", () => {
    expect(isListingVisible(10)).toBe(false);
    expect(isListingVisible(0)).toBe(false);
  });
  it("11 minutos continua visível com alerta", () => {
    expect(isListingVisible(11)).toBe(true);
    expect(listingBalanceState(11)).toBe("low");
  });
  it("50 minutos ativa alerta de recarga", () => {
    expect(listingBalanceState(50)).toBe("low");
  });
  it("51 minutos sem alerta", () => {
    expect(listingBalanceState(51)).toBe("ok");
  });
  it("idioma do comerciante", () => {
    expect(listingLang("es-ES")).toBe("es");
    expect(listingLang("pt-BR")).toBe("pt");
    expect(listingLang("fr-FR")).toBe("en");
  });
});
