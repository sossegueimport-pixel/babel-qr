import { describe, expect, it } from "vitest";
import { sanitizeListing, cleanUrl, whatsappLink } from "@/lib/directory/listing";

describe("vitrine — ficha", () => {
  it("publicar exige nome e cidade", () => {
    expect(() => sanitizeListing({ published: true, display_name: "Bar" })).toThrow();
  });
  it("remove tags HTML do texto", () => {
    expect(sanitizeListing({ display_name: "<script>x</script>Bar", city: "Rio" }).display_name).toBe("scriptx/scriptBar");
  });
  it("rejeita URL javascript:", () => {
    expect(cleanUrl("javascript:alert(1)")).toBeNull();
  });
  it("segmento inválido vira comércio", () => {
    expect(sanitizeListing({ segment: "hack" }).segment).toBe("comercio");
  });
  it("WhatsApp usa só dígitos", () => {
    expect(whatsappLink("+55 (45) 99999-0000", "Oi")).toBe("https://wa.me/5545999990000?text=Oi");
  });
});
