/** Catálogo de países suportados no cadastro do comerciante. */
export interface CountryConfig {
  code: string;
  name: string;
  currency: string;
  /** Chave usada na tabela plan_prices (a zona do euro compartilha "EU"). */
  priceRegion: string;
  locale: string;
  timezone: string;
  defaultLanguage: string;
}

export const COUNTRIES: CountryConfig[] = [
  {
    code: "BR",
    name: "Brasil",
    currency: "BRL",
    priceRegion: "BR",
    locale: "pt-BR",
    timezone: "America/Sao_Paulo",
    defaultLanguage: "pt-BR",
  },
  {
    code: "US",
    name: "United States",
    currency: "USD",
    priceRegion: "US",
    locale: "en-US",
    timezone: "America/New_York",
    defaultLanguage: "en-US",
  },
  {
    code: "GB",
    name: "United Kingdom",
    currency: "GBP",
    priceRegion: "GB",
    locale: "en-US",
    timezone: "Europe/London",
    defaultLanguage: "en-US",
  },
  {
    code: "FR",
    name: "France",
    currency: "EUR",
    priceRegion: "EU",
    locale: "fr-FR",
    timezone: "Europe/Paris",
    defaultLanguage: "fr-FR",
  },
  {
    code: "ES",
    name: "España",
    currency: "EUR",
    priceRegion: "EU",
    locale: "es-ES",
    timezone: "Europe/Madrid",
    defaultLanguage: "es-ES",
  },
  {
    code: "IT",
    name: "Italia",
    currency: "EUR",
    priceRegion: "EU",
    locale: "es-ES",
    timezone: "Europe/Rome",
    defaultLanguage: "it-IT",
  },
  {
    code: "DE",
    name: "Deutschland",
    currency: "EUR",
    priceRegion: "EU",
    locale: "en-US",
    timezone: "Europe/Berlin",
    defaultLanguage: "de-DE",
  },
  {
    code: "PT",
    name: "Portugal",
    currency: "EUR",
    priceRegion: "EU",
    locale: "pt-BR",
    timezone: "Europe/Lisbon",
    defaultLanguage: "pt-BR",
  },
  {
    code: "MX",
    name: "México",
    currency: "USD",
    priceRegion: "US",
    locale: "es-ES",
    timezone: "America/Mexico_City",
    defaultLanguage: "es-ES",
  },
  {
    code: "AR",
    name: "Argentina",
    currency: "USD",
    priceRegion: "US",
    locale: "es-ES",
    timezone: "America/Argentina/Buenos_Aires",
    defaultLanguage: "es-ES",
  },
];

export function getCountry(code: string): CountryConfig {
  return COUNTRIES.find((c) => c.code === code.toUpperCase()) ?? COUNTRIES[1]!;
}

export function isSupportedCountry(code: string): boolean {
  return COUNTRIES.some((c) => c.code === code.toUpperCase());
}
