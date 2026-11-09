import { describe, expect, it } from "vitest";
import { allPublicUrls, isIndexablePath, STATIC_PATHS } from "@/lib/seo/urls";
import { sanitizeIndexNowUrls, INDEXNOW_KEY_LOCATION } from "@/lib/seo/indexnow";
import { siteEntityGraph } from "@/lib/seo/entity";
import { allContentUrls, absoluteUrl } from "@/lib/content/registry";

describe("SEO — fundação técnica", () => {
  it("todas as URLs públicas usam o domínio canônico e são únicas", () => {
    const urls = allPublicUrls();
    expect(urls.every((u) => u.startsWith("https://touristtalk.com.br/"))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("inclui as páginas estáticas e todo o conteúdo localizado", () => {
    const urls = allPublicUrls();
    expect(urls.length).toBe(STATIC_PATHS.length + allContentUrls().length);
    expect(urls).toContain(absoluteUrl("/pricing"));
  });

  it("mantém rotas privadas fora do índice", () => {
    expect(isIndexablePath("/pricing")).toBe(true);
    expect(isIndexablePath("/admin")).toBe(false);
    expect(isIndexablePath("/q/ABC123")).toBe(false);
    expect(isIndexablePath("/api/public/indexnow")).toBe(false);
  });

  it("IndexNow descarta URLs externas e duplicadas", () => {
    const urls = sanitizeIndexNowUrls([
      "https://touristtalk.com.br/pricing",
      "https://touristtalk.com.br/pricing",
      "https://exemplo.com/pricing",
      "nao-e-url",
    ]);
    expect(urls).toEqual(["https://touristtalk.com.br/pricing"]);
    expect(INDEXNOW_KEY_LOCATION).toMatch(/^https:\/\/touristtalk\.com\.br\/[a-f0-9]{32}\.txt$/);
  });

  it("entidade TouristTalk é consistente", () => {
    const graph = siteEntityGraph();
    expect(graph.map((n) => n["@type"])).toEqual([
      "Organization",
      "WebSite",
      ["SoftwareApplication", "WebApplication"],
    ]);
    expect(graph[0]!["@id"]).toBe("https://touristtalk.com.br/#organization");
  });
});
