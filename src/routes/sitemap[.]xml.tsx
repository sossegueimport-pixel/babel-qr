import { createFileRoute } from "@tanstack/react-router";
import {
  absoluteUrl,
  allContentUrls,
  alternatesFor,
  xDefaultFor,
} from "@/lib/content/registry";
import { CONTENT_LASTMOD, STATIC_PATHS, staticLastmod } from "@/lib/seo/urls";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function buildSitemap(): string {
  const staticEntries = STATIC_PATHS.map(
    (path) =>
      `  <url>\n    <loc>${escapeXml(absoluteUrl(path))}</loc>\n    <lastmod>${staticLastmod(path)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${path === "/" ? "1.0" : "0.8"}</priority>\n  </url>`,
  );

  const contentEntries = allContentUrls().map(({ entity, url }) => {
    const alternates = alternatesFor(entity)
      .map(
        (a) =>
          `\n    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${escapeXml(a.href)}"/>`,
      )
      .join("");
    return `  <url>\n    <loc>${escapeXml(absoluteUrl(url))}</loc>\n    <lastmod>${
      entity.updated ?? CONTENT_LASTMOD
    }</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>${alternates}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(
      xDefaultFor(entity),
    )}"/>\n  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...staticEntries, ...contentEntries].join("\n")}
</urlset>`;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () =>
        new Response(buildSitemap(), {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        }),
    },
  },
});
