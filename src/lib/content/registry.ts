import { CONTENT_ENTITIES } from "./entities";
import {
  CONTENT_LOCALES,
  DEFAULT_CONTENT_LOCALE,
  HREFLANG,
  type ContentEntity,
  type ContentLocale,
  type LocalizedContent,
} from "./types";

export const SITE_ORIGIN = "https://touristtalk.com.br";

export function isContentLocale(value: string): value is ContentLocale {
  return (CONTENT_LOCALES as readonly string[]).includes(value);
}

export function normalizePath(path: string): string {
  return path.replace(/^\/+|\/+$/g, "");
}

/** URL relativa canônica de uma entidade em um idioma. */
export function urlFor(entity: ContentEntity, locale: ContentLocale): string {
  return `/${locale}/${entity.content[locale].path}`;
}

export function absoluteUrl(pathname: string): string {
  return `${SITE_ORIGIN}${pathname}`;
}

export function entityById(id: string): ContentEntity | undefined {
  return CONTENT_ENTITIES.find((e) => e.id === id);
}

export function resolveEntity(locale: ContentLocale, splat: string): ContentEntity | undefined {
  const path = normalizePath(splat);
  return CONTENT_ENTITIES.find((e) => e.content[locale].path === path);
}

export function childrenOf(id: string): ContentEntity[] {
  return CONTENT_ENTITIES.filter((e) => e.parentId === id);
}

/** Cadeia de ancestrais, da raiz até o pai direto. */
export function ancestorsOf(entity: ContentEntity): ContentEntity[] {
  const chain: ContentEntity[] = [];
  let current = entity.parentId ? entityById(entity.parentId) : undefined;
  while (current) {
    chain.unshift(current);
    current = current.parentId ? entityById(current.parentId) : undefined;
  }
  return chain;
}

export interface Alternate {
  locale: ContentLocale;
  hreflang: string;
  href: string;
}

export function alternatesFor(entity: ContentEntity): Alternate[] {
  return CONTENT_LOCALES.map((locale) => ({
    locale,
    hreflang: HREFLANG[locale],
    href: absoluteUrl(urlFor(entity, locale)),
  }));
}

export function xDefaultFor(entity: ContentEntity): string {
  return absoluteUrl(urlFor(entity, DEFAULT_CONTENT_LOCALE));
}

export function localized(entity: ContentEntity, locale: ContentLocale): LocalizedContent {
  return entity.content[locale];
}

/** Todas as páginas de conteúdo, para sitemap e links internos. */
export function allContentUrls(): { entity: ContentEntity; locale: ContentLocale; url: string }[] {
  return CONTENT_ENTITIES.flatMap((entity) =>
    CONTENT_LOCALES.map((locale) => ({ entity, locale, url: urlFor(entity, locale) })),
  );
}

const SCHEMA_TYPE: Record<ContentEntity["kind"], string> = {
  country: "TouristDestination",
  destination: "TouristDestination",
  attraction: "TouristAttraction",
  situation: "WebPage",
  // Evento sem data fixa publicada: TouristAttraction evita declarar startDate inexistente.
  event: "TouristAttraction",
  hub: "WebPage",
};

/** JSON-LD representando exatamente o conteúdo da página. */
export function jsonLdFor(entity: ContentEntity, locale: ContentLocale) {
  const page = localized(entity, locale);
  const url = absoluteUrl(urlFor(entity, locale));
  const trail = [...ancestorsOf(entity), entity];

  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "TouristTalk",
        item: absoluteUrl("/"),
      },
      ...trail.map((node, index) => ({
        "@type": "ListItem",
        position: index + 2,
        name: localized(node, locale).breadcrumb,
        item: absoluteUrl(urlFor(node, locale)),
      })),
    ],
  };

  const faq =
    page.faq.length > 0
      ? {
          "@type": "FAQPage",
          mainEntity: page.faq.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }
      : null;

  const place: Record<string, unknown> | null =
    entity.kind === "situation" || entity.kind === "hub"
      ? null
      : {
          "@type": SCHEMA_TYPE[entity.kind],
          name: page.name,
          description: page.metaDescription,
          url,
          ...(entity.sameAs ? { sameAs: entity.sameAs } : {}),
          ...(entity.touristType ? { touristType: entity.touristType } : {}),
          availableLanguage: entity.availableLanguage,
          ...(entity.geo
            ? {
                address: {
                  "@type": "PostalAddress",
                  addressCountry: entity.geo.countryCode,
                  ...(entity.geo.region ? { addressRegion: entity.geo.region } : {}),
                  ...(entity.geo.city ? { addressLocality: entity.geo.city } : {}),
                },
                ...(entity.geo.lat != null && entity.geo.lon != null
                  ? {
                      geo: {
                        "@type": "GeoCoordinates",
                        latitude: entity.geo.lat,
                        longitude: entity.geo.lon,
                      },
                    }
                  : {}),
              }
            : {}),
          ...(childrenOf(entity.id).filter((c) => c.kind === "attraction").length > 0
            ? {
                includesAttraction: childrenOf(entity.id)
                  .filter((c) => c.kind === "attraction")
                  .map((c) => ({
                    "@type": "TouristAttraction",
                    name: localized(c, locale).name,
                    url: absoluteUrl(urlFor(c, locale)),
                  })),
              }
            : {}),
        };

  const webPage = {
    "@type": "WebPage",
    "@id": url,
    url,
    name: page.metaTitle,
    description: page.metaDescription,
    inLanguage: HREFLANG[locale],
    isPartOf: {
      "@type": "WebSite",
      name: "TouristTalk",
      url: absoluteUrl("/"),
    },
    ...(place ? { about: place } : {}),
  };

  const graph: Record<string, unknown>[] = [webPage, breadcrumb];
  if (faq) graph.push(faq);
  if (place) graph.push(place);

  return { "@context": "https://schema.org", "@graph": graph };
}

export { CONTENT_ENTITIES, CONTENT_LOCALES, DEFAULT_CONTENT_LOCALE };
export type { ContentEntity, ContentLocale };
