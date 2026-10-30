import { describe, expect, it } from "bun:test";
import { detectAiBot, isTrackablePath } from "./ai-bots";

describe("detectAiBot", () => {
  it("reconhece GPTBot", () => expect(detectAiBot("Mozilla/5.0; compatible; GPTBot/1.1")).toBe("GPTBot"));
  it("reconhece ClaudeBot", () => expect(detectAiBot("ClaudeBot/1.0")).toBe("Claude"));
  it("reconhece Perplexity", () => expect(detectAiBot("PerplexityBot/1.0")).toBe("Perplexity"));
  it("navegador comum não é robô", () => expect(detectAiBot("Mozilla/5.0 (iPhone) Safari/604.1")).toBeNull());
});

describe("isTrackablePath", () => {
  it("ignora API e assets", () => {
    expect(isTrackablePath("/api/public/x")).toBe(false);
    expect(isTrackablePath("/assets/a.js")).toBe(false);
  });
  it("conta llms-full.txt", () => expect(isTrackablePath("/llms-full.txt")).toBe(true));
});
