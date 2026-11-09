import { describe, expect, it } from "vitest";
import { quickReply } from "./quick-replies";

describe("quickReply", () => {
  it("responde saudação sem IA", () => {
    expect(quickReply("oi")).toContain("TouristTalk");
  });
  it("turista não paga pelo QR", () => {
    expect(quickReply("o turista paga alguma coisa?")).toContain("100% gratuito");
  });
  it("demo limitada a 2 minutos em inglês/espanhol", () => {
    expect(quickReply("quero testar")).toContain("2 minutos");
  });
  it("idiomas: 27", () => {
    expect(quickReply("quantos idiomas?")).toContain("27");
  });
  it("pergunta complexa segue para IA", () => {
    expect(quickReply("tenho uma pousada em Paraty com 12 quartos, serve para recepção noturna e passeios de barco?")).toBeNull();
  });
});
