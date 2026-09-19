import { Link } from "@tanstack/react-router";
import { ArrowRight, QrCode } from "lucide-react";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { HUB_CONTENT, HUB_PATHS, type HubContent } from "@/lib/content/communicate";
import { SITE_ORIGIN } from "@/lib/content/registry";
import type { ContentLocale } from "@/lib/content/types";
import { NICHES } from "@/lib/niches";

export function hubHead(locale: ContentLocale) {
  const page = HUB_CONTENT[locale];
  const url = `${SITE_ORIGIN}${page.path}`;

  return {
    meta: [
      { title: page.metaTitle },
      { name: "description", content: page.metaDescription },
      { property: "og:title", content: page.metaTitle },
      { property: "og:description", content: page.metaDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { property: "og:locale", content: page.hreflang.replace("-", "_") },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: url },
      { rel: "alternate", hreflang: "en", href: `${SITE_ORIGIN}${HUB_PATHS.en}` },
      { rel: "alternate", hreflang: "pt-BR", href: `${SITE_ORIGIN}${HUB_PATHS["pt-br"]}` },
      { rel: "alternate", hreflang: "es", href: `${SITE_ORIGIN}${HUB_PATHS.es}` },
      { rel: "alternate", hreflang: "x-default", href: `${SITE_ORIGIN}${HUB_PATHS.en}` },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              "@id": url,
              url,
              name: page.metaTitle,
              description: page.metaDescription,
              inLanguage: page.hreflang,
              isPartOf: { "@type": "WebSite", name: "TouristTalk", url: `${SITE_ORIGIN}/` },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "TouristTalk", item: `${SITE_ORIGIN}/` },
                { "@type": "ListItem", position: 2, name: page.h1, item: url },
              ],
            },
            {
              "@type": "FAQPage",
              mainEntity: page.faq.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ],
        }),
      },
    ],
  };
}

function LocaleLinks({ current }: { current: ContentLocale }) {
  const items: { locale: ContentLocale; label: string; to: "/communicate" | "/comunicar" | "/comunicarse" }[] = [
    { locale: "en", label: "English", to: "/communicate" },
    { locale: "pt-br", label: "Português", to: "/comunicar" },
    { locale: "es", label: "Español", to: "/comunicarse" },
  ];
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Language versions">
      {items.map((i) => (
        <Link
          key={i.locale}
          to={i.to}
          hrefLang={HUB_CONTENT[i.locale].hreflang}
          className={`rounded-full border px-3 py-1 text-sm ${
            i.locale === current
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function CommunicateHub({ locale }: { locale: ContentLocale }) {
  const page: HubContent = HUB_CONTENT[locale];

  return (
    <SitePage>
      <PageIntro title={page.h1} subtitle={page.summary} />

      <section className="mx-auto max-w-5xl px-5 py-10">
        <LocaleLinks current={locale} />

        <div className="card-soft mt-8 p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <QrCode aria-hidden="true" size={22} className="text-primary" />
            {page.answerHeading}
          </h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-3">
            {page.answerSteps.map((step, i) => (
              <li key={step} className="rounded-lg border border-border/60 p-4">
                <p className="font-display text-2xl font-extrabold text-primary">{i + 1}</p>
                <p className="mt-2 text-sm text-muted-foreground">{step}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm font-medium">{page.freeNote}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/demo" className="btn-base btn-primary px-4 py-2 text-sm">
              {page.touristCta}
            </Link>
            <Link to="/pricing" className="btn-base btn-secondary px-4 py-2 text-sm">
              {page.businessCta}
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <h2 className="text-2xl font-bold">{page.situationsHeading}</h2>
          <p className="mt-2 max-w-3xl text-muted-foreground">{page.situationsIntro}</p>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {page.situations.map((s) => {
              const Icon = s.icon;
              return (
                <li key={s.id} className="card-soft flex flex-col p-5">
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <Icon aria-hidden="true" size={20} className="text-primary" />
                    {s.title}
                  </h3>
                  <dl className="mt-3 grid gap-2 text-sm">
                    <div>
                      <dt className="font-semibold">{page.touristHeading}</dt>
                      <dd className="text-muted-foreground">{s.tourist}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold">{page.businessHeading}</dt>
                      <dd className="text-muted-foreground">{s.business}</dd>
                    </div>
                  </dl>
                  <Link
                    to={s.to}
                    className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary underline"
                  >
                    {s.title}
                    <ArrowRight aria-hidden="true" size={14} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card-soft p-6">
            <h2 className="text-xl font-bold">{page.touristHeading}</h2>
            <ul className="mt-4 grid gap-2 text-sm text-muted-foreground">
              {page.touristPains.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
            <Link to="/for-travelers" className="mt-5 inline-flex text-sm font-medium underline">
              {page.touristCta}
            </Link>
          </div>
          <div className="card-soft p-6">
            <h2 className="text-xl font-bold">{page.businessHeading}</h2>
            <ul className="mt-4 grid gap-2 text-sm text-muted-foreground">
              {page.businessPains.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
            <Link to="/for-business" className="mt-5 inline-flex text-sm font-medium underline">
              {page.businessCta}
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border/60">
        <div className="mx-auto max-w-5xl px-5 py-12">
          <h2 className="text-2xl font-bold">{page.segmentsHeading}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {NICHES.map((n) => (
              <li key={n.slug}>
                <Link
                  to={n.route}
                  className="card-soft flex items-center gap-3 p-4 text-sm font-medium hover:bg-muted/40"
                >
                  <span aria-hidden="true">{n.icon}</span>
                  {n.title}
                </Link>
              </li>
            ))}
          </ul>

          <h2 className="mt-12 text-2xl font-bold">{page.placesHeading}</h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {page.crossLinks.map((c) => (
              <li key={c.splat}>
                <Link
                  to="/$locale/$"
                  params={{ locale: c.locale, _splat: c.splat }}
                  hrefLang={HUB_CONTENT[c.locale].hreflang}
                  className="rounded-full border border-border px-4 py-2 text-sm hover:bg-muted"
                >
                  {c.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/how-it-works"
                className="rounded-full border border-border px-4 py-2 text-sm hover:bg-muted"
              >
                TouristTalk
              </Link>
            </li>
          </ul>
        </div>
      </section>

      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-3xl px-5 py-12">
          <h2 className="text-2xl font-bold">{page.faqHeading}</h2>
          <dl className="mt-6 grid gap-5">
            {page.faq.map((f) => (
              <div key={f.q}>
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </SitePage>
  );
}
