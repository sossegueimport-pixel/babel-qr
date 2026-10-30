import { createFileRoute } from "@tanstack/react-router";
import { absoluteUrl, allContentUrls, localized } from "@/lib/content/registry";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo/entity";
import { HREFLANG } from "@/lib/content/types";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Feed Atom público: só conteúdo editorial (sem dados de usuários). */
function buildFeed(): string {
  const updated = new Date().toISOString().slice(0, 10) + "T00:00:00Z";
  const entries = allContentUrls().map(({ entity, locale, url }) => {
    const p = localized(entity, locale);
    const href = absoluteUrl(url);
    return `<entry><title>${esc(p.metaTitle)}</title><link href="${href}" hreflang="${HREFLANG[locale]}"/><id>${href}</id><updated>${updated}</updated><summary>${esc(p.summary || p.metaDescription)}</summary></entry>`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>${esc(SITE_NAME)}</title>
<subtitle>${esc(SITE_DESCRIPTION)}</subtitle>
<link href="${absoluteUrl("/feed.xml")}" rel="self"/>
<link href="${absoluteUrl("/")}"/>
<id>${absoluteUrl("/")}</id>
<updated>${updated}</updated>
${entries.join("\n")}
</feed>`;
}

export const Route = createFileRoute("/feed.xml")({
  server: {
    handlers: {
      GET: () =>
        new Response(buildFeed(), {
          headers: { "Content-Type": "application/atom+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
        }),
    },
  },
});
