/**
 * Entidade digital canônica do TouristTalk (Fase A).
 * Fonte única para JSON-LD de Organization, WebSite e SoftwareApplication.
 * Não toca em autenticação, Conversation, Session, QR, créditos ou pagamentos.
 */
import { SITE_ORIGIN } from "@/lib/content/registry";

export const SITE_NAME = "TouristTalk";

export const SITE_DESCRIPTION =
  "TouristTalk é uma plataforma de comunicação e tradução de voz em tempo real para atendimento turístico presencial: o visitante escaneia um QR Code, escolhe seu idioma e conversa com o atendente em dois aparelhos.";

export const SITE_DESCRIPTION_EN =
  "TouristTalk is a real-time voice communication and translation layer for in-person tourism service: the visitor scans a QR code, picks a language and talks with the local attendant on two phones.";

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
    areaServed: [
      { "@type": "Country", name: "Brasil" },
      { "@type": "Place", name: "Worldwide" },
    ],
    knowsLanguage: ["pt-BR", "en", "es", "fr", "de", "it", "ja"],
    ...(SITE_SAME_AS.length > 0 ? { sameAs: SITE_SAME_AS } : {}),
    parentOrganization: {
      "@type": "Organization",
      name: "PagCar",
      url: "https://pagcar.com.br/",
      email: "contato@pagcar.com.br",
      owns: [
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
    description: SITE_DESCRIPTION,
    inLanguage: ["pt-BR", "en", "es"],
    availableOnDevice: "Smartphone",
    publisher: { "@id": ORGANIZATION_ID },
    audience: [
      { "@type": "Audience", audienceType: "Turista estrangeiro" },
      { "@type": "Audience", audienceType: "Estabelecimento de turismo" },
    ],
    featureList: [
      "Atendimento multilíngue por QR Code entre turista e atendente",
      "Acesso por QR Code, sem instalar aplicativo",
      "Atendimento por ponto e por canal do estabelecimento",
      "Gratuito para o turista; contratado pelo estabelecimento",
    ],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "BRL",
      description: "Gratuito para o turista. O estabelecimento contrata minutos pré-pagos.",
    },
  };
}

/** Grafo da entidade, usado na home. Demais páginas referenciam por @id. */
export function siteEntityGraph() {
  return [organizationNode(), webSiteNode(), softwareApplicationNode()];
}
