import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import {
  absoluteUrl,
  alternatesFor,
  ancestorsOf,
  childrenOf,
  entityById,
  isContentLocale,
  jsonLdFor,
  localized,
  resolveEntity,
  urlFor,
  xDefaultFor,
  CONTENT_LOCALES,
} from "@/lib/content/registry";
import { HTML_LANG, LOCALE_LABEL, type ContentLocale } from "@/lib/content/types";

export const Route = createFileRoute("/$locale/$")({
  loader: ({ params }) => {
    const locale = params.locale.toLowerCase();
    if (!isContentLocale(locale)) throw notFound();
    const entity = resolveEntity(locale, params._splat ?? "");
    if (!entity) throw notFound();
    return { entityId: entity.id, locale };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Unavailable — TouristTalk" }, { name: "robots", content: "noindex" }] };
    }
    const entity = entityById(loaderData.entityId)!;
    const locale = loaderData.locale as ContentLocale;
    const page = localized(entity, locale);
    const canonical = absoluteUrl(urlFor(entity, locale));

    return {
      meta: [
        { title: page.metaTitle },
        { name: "description", content: page.metaDescription },
        { property: "og:title", content: page.metaTitle },
        { property: "og:description", content: page.metaDescription },
        { property: "og:url", content: canonical },
        { property: "og:type", content: "article" },
        { property: "og:locale", content: HTML_LANG[locale] },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [
        { rel: "canonical", href: canonical },
        ...alternatesFor(entity).map((a) => ({
          rel: "alternate",
          hrefLang: a.hreflang,
          href: a.href,
        })),
        { rel: "alternate", hrefLang: "x-default", href: xDefaultFor(entity) },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(jsonLdFor(entity, locale)),
        },
      ],
    };
  },
  component: ContentPage,
});

function ContentPage() {
  const { entityId, locale } = Route.useLoaderData();
  const entity = entityById(entityId)!;
  const page = localized(entity, locale as ContentLocale);
  const trail = ancestorsOf(entity);
  const children = childrenOf(entity.id);
  const t = COPY[locale as ContentLocale];

  return (
    <SitePage>
      <article lang={HTML_LANG[locale as ContentLocale]}>
        <section className="surface-gradient border-b border-border/60">
          <div className="mx-auto max-w-4xl px-5 py-12">
            <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
              <ol className="flex flex-wrap items-center gap-1">
                <li>
                  <Link to="/" className="hover:underline">
                    TouristTalk
                  </Link>
                </li>
                {trail.map((node) => (
                  <li key={node.id} className="flex items-center gap-1">
                    <span aria-hidden="true">/</span>
                    <Link
                      to="/$locale/$"
                      params={{
                        locale,
                        _splat: localized(node, locale as ContentLocale).path,
                      }}
                      className="hover:underline"
                    >
                      {localized(node, locale as ContentLocale).breadcrumb}
                    </Link>
                  </li>
                ))}
                <li className="flex items-center gap-1" aria-current="page">
                  <span aria-hidden="true">/</span>
                  <span className="text-foreground">{page.breadcrumb}</span>
                </li>
              </ol>
            </nav>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">{page.h1}</h1>
            <p className="mt-4 text-lg text-muted-foreground">{page.summary}</p>

            <div className="mt-8 grid max-w-md gap-3 sm:grid-cols-2">
              <Link to="/auth" className="btn-base btn-primary w-full">
                {t.ctaBusiness}
              </Link>
              <Link to="/demo" className="btn-base btn-secondary w-full">
                {t.ctaDemo}
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-12">
          <div className="grid gap-5 md:grid-cols-2">
            {page.sections.map((s) => (
              <div key={s.heading} className="card-soft p-5">
                <h2 className="font-bold">{s.heading}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>

          {page.helpSituations && page.helpSituations.length > 0 && (
            <div className="mt-12">
              <h2 className="text-2xl font-bold">{t.helpTitle}</h2>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {page.helpSituations.map((item) => (
                  <li key={item.text} className="card-soft flex gap-3 p-4">
                    <span aria-hidden="true" className="text-xl">
                      {item.icon}
                    </span>
                    <span className="text-sm text-muted-foreground">{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {page.phrases && page.phrases.length > 0 && (
            <div className="mt-12">
              <h2 className="text-2xl font-bold">{t.phrasesTitle}</h2>
              <div className="card-soft mt-5 overflow-x-auto p-1">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      <th scope="col" className="p-3 font-semibold">
                        English
                      </th>
                      <th scope="col" className="p-3 font-semibold">
                        Português
                      </th>
                      <th scope="col" className="p-3 font-semibold">
                        Español
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {page.phrases.map((p) => (
                      <tr key={p.en} className="border-t border-border/60">
                        <td className="p-3">{p.en}</td>
                        <td className="p-3">{p.pt}</td>
                        <td className="p-3">{p.es}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{t.phrasesFooter}</p>
            </div>
          )}

          <div className="mt-8 rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">{t.languagesLabel}:</strong>{" "}
              {entity.availableLanguage.join(", ")}
            </p>
            {page.officialNote && <p className="mt-3">{page.officialNote}</p>}
          </div>

          {page.faq.length > 0 && (
            <div className="mt-12">
              <h2 className="text-2xl font-bold">{t.faqTitle}</h2>
              <dl className="mt-5 grid gap-4">
                {page.faq.map((item) => (
                  <div key={item.q} className="card-soft p-5">
                    <dt className="font-semibold">{item.q}</dt>
                    <dd className="mt-2 text-sm text-muted-foreground">{item.a}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {children.length > 0 && (
            <div className="mt-12">
              <h2 className="text-2xl font-bold">{t.exploreTitle}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {children.map((child) => (
                  <li key={child.id}>
                    <Link
                      to="/$locale/$"
                      params={{
                        locale,
                        _splat: localized(child, locale as ContentLocale).path,
                      }}
                      className="card-soft block p-4 hover:border-primary"
                    >
                      <span className="font-semibold">
                        {localized(child, locale as ContentLocale).name}
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {localized(child, locale as ContentLocale).summary}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-12 text-sm text-muted-foreground">
            <p className="font-semibold text-foreground">{t.otherLanguages}</p>
            <ul className="mt-2 flex flex-wrap gap-3">
              {CONTENT_LOCALES.filter((l) => l !== locale).map((l) => (
                <li key={l}>
                  <Link
                    to="/$locale/$"
                    params={{ locale: l, _splat: localized(entity, l).path }}
                    hrefLang={HTML_LANG[l]}
                    className="underline"
                  >
                    {LOCALE_LABEL[l]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </article>
    </SitePage>
  );
}

const COPY: Record<
  ContentLocale,
  {
    ctaBusiness: string;
    ctaDemo: string;
    faqTitle: string;
    exploreTitle: string;
    languagesLabel: string;
    otherLanguages: string;
    helpTitle: string;
    phrasesTitle: string;
    phrasesFooter: string;
  }
> = {
  "pt-br": {
    ctaBusiness: "Criar meu QR Code",
    ctaDemo: "Testar a demonstração",
    faqTitle: "Perguntas frequentes",
    exploreTitle: "Explore também",
    languagesLabel: "Idiomas disponíveis",
    otherLanguages: "Esta página em outros idiomas",
    helpTitle: "Onde o TouristTalk ajuda",
    phrasesTitle: "Frases úteis",
    phrasesFooter: "Precisa de mais do que uma frase pronta? Fale naturalmente com o TouristTalk.",
  },
  en: {
    ctaBusiness: "Create my QR code",
    ctaDemo: "Try the demo",
    faqTitle: "Frequently asked questions",
    exploreTitle: "Explore further",
    languagesLabel: "Available languages",
    otherLanguages: "This page in other languages",
    helpTitle: "Where TouristTalk helps",
    phrasesTitle: "Useful phrases",
    phrasesFooter: "Need more than a fixed phrase? Just speak naturally with TouristTalk.",
  },
  es: {
    ctaBusiness: "Crear mi código QR",
    ctaDemo: "Probar la demostración",
    faqTitle: "Preguntas frecuentes",
    exploreTitle: "Explora también",
    languagesLabel: "Idiomas disponibles",
    otherLanguages: "Esta página en otros idiomas",
    helpTitle: "Dónde ayuda TouristTalk",
    phrasesTitle: "Frases útiles",
    phrasesFooter: "¿Necesitas más que una frase hecha? Habla con naturalidad con TouristTalk.",
  },
};
