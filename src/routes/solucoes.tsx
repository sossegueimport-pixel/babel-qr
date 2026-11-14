import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { COMPARISON, NICHES, SEGMENT_LINK_LABELS } from "@/lib/niches";
import { ArrowRight } from "lucide-react";
import { SITE_ORIGIN } from "@/lib/content/registry";
import { useI18n } from "@/lib/i18n";

const title = "Segmentos atendidos — TouristTalk";
const description =
  "Hotéis, restaurantes, quiosques, receptivos, transporte, lojas e eventos: como atender visitantes estrangeiros por QR Code em cada tipo de operação.";

export const Route = createFileRoute("/solucoes")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/solucoes" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Segmentos TouristTalk",
          itemListElement: NICHES.map((n, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: n.title,
            url: `${SITE_ORIGIN}${n.route}`,
          })),
        }),
      },
    ],
  }),
  component: Solucoes,
});

function Solucoes() {
  const { tx } = useI18n();
  return (
    <SitePage>
      <PageIntro
        title={tx("Segmentos atendidos", "Industries we serve")}
        subtitle={tx(description, "Hotels, restaurants, kiosks, tours, transport, shops and events serving tourists in any language.")}
      />

      <section className="mx-auto max-w-5xl px-5 py-12">
        <ul className="grid gap-4 sm:grid-cols-2">
          {NICHES.map((n) => (
            <li key={n.slug}>
              <Link to={n.route} className="card-soft flex h-full flex-col p-5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring">
              <h2 className="text-lg font-bold">
                <span aria-hidden="true" className="mr-2">{n.icon}</span>
                {tx(n.title, SEGMENT_LINK_LABELS[n.slug]?.title ?? n.title)}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">{tx(n.cardTitle, SEGMENT_LINK_LABELS[n.slug]?.summary ?? n.cardTitle)}</p>
              <span className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold text-primary">
                {tx(n.cardCta, SEGMENT_LINK_LABELS[n.slug]?.cta ?? n.cardCta)}<ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-12">
          <h2 className="text-2xl font-bold">{tx("Alternativas x TouristTalk", "Alternatives vs TouristTalk")}</h2>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-3 pr-4 font-semibold">{tx("O que o comerciante tenta fazer", "What the merchant tries")}</th>
                  <th className="py-3 pr-4 font-semibold">{tx("O problema que ele enfrenta", "The problem they face")}</th>
                  <th className="py-3 font-semibold">{tx("Como o TouristTalk resolve", "How TouristTalk solves it")}</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.attempt} className="border-b border-border/60 align-top">
                    <td className="py-3 pr-4 font-medium">{row.attempt}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{row.problem}</td>
                    <td className="py-3 text-muted-foreground">{row.solution}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
