import { createFileRoute } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import { NichePageView } from "@/components/site/NichePage";
import { nicheBySlug, nicheJsonLd } from "@/lib/niches";

const niche = nicheBySlug("eventos");

export const Route = createFileRoute("/eventos")({
  head: () => ({
    meta: [
      { title: niche.metaTitle },
      { name: "description", content: niche.metaDescription },
      { property: "og:title", content: niche.metaTitle },
      { property: "og:description", content: niche.metaDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/eventos" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(nicheJsonLd(niche)) }],
  }),
  component: () => (
    <SitePage>
      <NichePageView niche={niche} />
    </SitePage>
  ),
});
