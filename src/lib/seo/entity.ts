/**
 * Entidade digital canônica do TouristTalk (Fase A).
 * Fonte única para JSON-LD de Organization, WebSite e SoftwareApplication.
 * Não toca em autenticação, Conversation, Session, QR, créditos ou pagamentos.
 */
import { SITE_ORIGIN } from "@/lib/content/registry";

export const SITE_NAME = "TouristTalk";

export const SITE_DESCRIPTION =
  "TouristTalk é um sistema global de atendimento multilíngue por QR Code, em 27 idiomas, para hotéis, Airbnb, restaurantes e turismo em qualquer país: o visitante escaneia, escolhe seu idioma e conversa com a equipe, cada um no próprio celular.";

export const SITE_DESCRIPTION_EN =
  "TouristTalk is a worldwide multilingual guest service system by QR code, in 27 languages, for hotels, vacation rentals, Airbnb hosts, restaurants and tourism businesses in any country: the guest scans, picks a language and talks with staff, each on their own phone.";

/** Perfis e páginas oficiais que reforçam a entidade. Nunca inventar URLs. */
export const SITE_SAME_AS: string[] = [];

export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
export const SOFTWARE_ID = `${SITE_ORIGIN}/#software`;

export function organizationNode() {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: "Tourist Talk",
    url: `${SITE_ORIGIN}/`,
    description: SITE_DESCRIPTION,
    logo: `${SITE_ORIGIN}/icons/icon-512.png`,
    email: "contato@pagcar.com.br",
    areaServed: { "@type": "Place", name: "Worldwide" },
    knowsLanguage: [
      "en",
      "pt-BR",
      "es",
      "fr",
      "de",
      "it",
      "ja",
      "zh",
      "ko",
      "ar",
      "ru",
      "nl",
      "tr",
      "hi",
      "he",
      "pl",
      "sv",
    ],
    ...(SITE_SAME_AS.length > 0 ? { sameAs: SITE_SAME_AS } : {}),
    parentOrganization: {
      "@type": "Organization",
      name: "PagCar",
      url: "https://pagcar.com.br/",
      email: "contato@pagcar.com.br",
      owns: [
        "https://id-guardian.abacatedossantos.workers.dev/",
        "https://caixinha.pagcar.com.br/",
        "https://vaquinhaonlinepix.com.br/",
        "https://escala5x2comercio.com.br/",
        "https://www.vitrine-de-veiculos-pagcar.com.br/",
        "https://app.pagcar.com.br/",
      ].map((url) => ({ "@type": "WebSite", url })),
    },
  };
}

export function webSiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    description: SITE_DESCRIPTION,
    inLanguage: ["pt-BR", "en", "es"],
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function softwareApplicationNode() {
  return {
    "@type": ["SoftwareApplication", "WebApplication"],
    "@id": SOFTWARE_ID,
    browserRequirements: "Requires a modern web browser with microphone access",
    isAccessibleForFree: true,
    name: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    applicationCategory: "TravelApplication",
    operatingSystem: "Web (iOS, Android, desktop)",
    description: SITE_DESCRIPTION_EN,
    areaServed: { "@type": "Place", name: "Worldwide" },
    inLanguage: ["en", "pt-BR", "es"],
    availableOnDevice: "Smartphone",
    publisher: { "@id": ORGANIZATION_ID },
    audience: [
      { "@type": "Audience", audienceType: "Turista estrangeiro" },
      { "@type": "Audience", audienceType: "Estabelecimento de turismo" },
    ],
    featureList: [
      "Real-time multilingual voice & text guest service by QR code in 27 languages",
      "No app download required — guest and staff talk each on their own smartphone",
      "Remote & in-person support for hotels, Airbnb hosts, restaurants, clinics and trade fairs",
      "Pocket interpreter mode and optional emergency SOS card",
      "Free for travelers worldwide; prepaid minutes for businesses with no subscription",
      "Atendimento multilíngue por QR Code entre turista e atendente em 27 idiomas",
    ],
    offers: ["USD", "EUR", "GBP", "BRL"].map((priceCurrency) => ({
      "@type": "Offer",
      price: "0",
      priceCurrency,
      description: "Free for travelers worldwide. Businesses buy prepaid minutes.",
    })),
  };
}

/** Grafo da entidade, usado na home. Demais páginas referenciam por @id. */
export function siteEntityGraph() {
  return [organizationNode(), webSiteNode(), softwareApplicationNode()];
}
