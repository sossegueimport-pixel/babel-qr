import { createFileRoute } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import { NichePageView } from "@/components/site/NichePage";
import { NICHES, nicheJsonLd } from "@/lib/niches";

const niche = NICHES[2]!;

export const Route = createFileRoute("/para-motoristas")({
  head: () => ({
    meta: [
      { title: niche.metaTitle },
      { name: "description", content: niche.metaDescription },
      { property: "og:title", content: niche.metaTitle },
      { property: "og:description", content: niche.metaDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: nicheJsonLd(niche).map((ld) => ({
      type: "application/ld+json",
      children: JSON.stringify(ld),
    })),
  }),
  component: () => (
    <SitePage>
      <NichePageView niche={niche} />
    </SitePage>
  ),
});
