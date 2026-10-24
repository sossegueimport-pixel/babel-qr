import { describe, expect, test } from "bun:test";
import { DEMO_GUEST_LANGUAGES, ENABLED_LANGUAGES, shortCode } from "./languages";

describe("catálogo de idiomas", () => {
  test("teste fica só com inglês e espanhol", () => {
    expect([...DEMO_GUEST_LANGUAGES]).toEqual(["en-US", "es-ES"]);
  });
  test("versão paga inclui chinês, tailandês, russo e africâner", () => {
    const codes = ENABLED_LANGUAGES.map((l) => l.code);
    for (const c of ["zh-CN", "th-TH", "ru-RU", "af-ZA"]) expect(codes).toContain(c);
  });
  test("chinês usa o código exigido pela Azure", () => {
    expect(shortCode("zh-CN")).toBe("zh-Hans");
    expect(shortCode("en-US")).toBe("en");
  });
});
