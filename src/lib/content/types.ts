/**
 * Camada pública de conteúdo (SEO/GEO/AEO).
 * Não toca em autenticação, Conversation, Session, QR, Point, Canal, créditos ou pagamentos.
 * Aqui só existem dados públicos, editoriais e estáveis.
 */

/** Idiomas da camada de conteúdo. Adicionar um idioma = adicionar entradas, não estrutura. */
export const CONTENT_LOCALES = ["pt-br", "en", "es"] as const;
export type ContentLocale = (typeof CONTENT_LOCALES)[number];

export const DEFAULT_CONTENT_LOCALE: ContentLocale = "pt-br";

/** Código hreflang de cada locale (x-default definido no gerador de <link>). */
export const HREFLANG: Record<ContentLocale, string> = {
  "pt-br": "pt-BR",
  en: "en",
  es: "es",
};

/** Idioma HTML de cada locale. */
export const HTML_LANG: Record<ContentLocale, string> = {
  "pt-br": "pt-BR",
  en: "en",
  es: "es",
};

export const LOCALE_LABEL: Record<ContentLocale, string> = {
  "pt-br": "Português",
  en: "English",
  es: "Español",
};

export type ContentKind = "country" | "destination" | "attraction" | "situation";

export interface FaqItem {
  q: string;
  a: string;
}

export interface ContentSection {
  heading: string;
  body: string;
}

export interface LocalizedContent {
  /** Caminho canônico, sem locale e sem barra inicial. Ex.: "paises/brasil" */
  path: string;
  name: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  /** Resposta direta, em uma ou duas frases, no topo da página. */
  summary: string;
  sections: ContentSection[];
  faq: FaqItem[];
  /** Rótulo curto usado em breadcrumbs e listas internas. */
  breadcrumb: string;
}

export interface ContentEntity {
  id: string;
  kind: ContentKind;
  parentId?: string;
  /** Público principal da página: turista, negócio, ou ambos. */
  audience: "tourist" | "business" | "both";
  geo?: {
    countryCode: string;
    countryName: string;
    region?: string;
    city?: string;
    lat?: number;
    lon?: number;
  };
  /** Identificadores externos estáveis (Wikipedia/Wikidata). Nunca inventar. */
  sameAs?: string[];
  touristType?: string[];
  availableLanguage: string[];
  /** Data ISO (YYYY-MM-DD) da última alteração real de conteúdo. Alimenta lastmod. */
  updated?: string;
  content: Record<ContentLocale, LocalizedContent>;
}
