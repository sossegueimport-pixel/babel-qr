import { createFileRoute } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import { NichePageView } from "@/components/site/NichePage";
import { AIRBNB_NICHE } from "@/lib/seo/segment-context";
import { nicheJsonLd } from "@/lib/niches";
import { siteEntityGraph } from "@/lib/seo/entity";

export const Route = createFileRoute("/airbnb")({
  head: () => ({
    meta: [
      { title: AIRBNB_NICHE.metaTitle },
      { name: "description", content: AIRBNB_NICHE.metaDescription },
      { property: "og:title", content: AIRBNB_NICHE.metaTitle },
      { property: "og:description", content: AIRBNB_NICHE.metaDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://touristtalk.com.br/airbnb" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/airbnb" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [...siteEntityGraph(), ...nicheJsonLd(AIRBNB_NICHE)["@graph"]],
    }) }],
  }),
  component: AirbnbPage,
});

function AirbnbPage() {
  return <SitePage><NichePageView niche={AIRBNB_NICHE} /></SitePage>;
}