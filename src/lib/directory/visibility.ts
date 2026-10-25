/**
 * Vitrine — regra de visibilidade por saldo (pura, testável).
 * Só aparece quem tem TouristTalk funcionando: saldo > 10 min.
 * Com 50 min ou menos, o comerciante recebe alerta de recarga.
 */
export const LISTING_ALERT_MINUTES = 50;
export const LISTING_PAUSE_MINUTES = 10;

export type ListingBalanceState = "ok" | "low" | "paused";

export function listingBalanceState(remainingMinutes: number): ListingBalanceState {
  if (remainingMinutes <= LISTING_PAUSE_MINUTES) return "paused";
  if (remainingMinutes <= LISTING_ALERT_MINUTES) return "low";
  return "ok";
}

export function isListingVisible(remainingMinutes: number): boolean {
  return listingBalanceState(remainingMinutes) !== "paused";
}

type Lang = "pt" | "en" | "es";
export function listingLang(nativeLanguage: string | null | undefined): Lang {
  const l = String(nativeLanguage ?? "").toLowerCase();
  if (l.startsWith("es")) return "es";
  if (l.startsWith("pt")) return "pt";
  return "en";
}

const TEXT = {
  pt: {
    low: (m: number) => `Atenção: restam ${m} minutos. Com ${LISTING_PAUSE_MINUTES} minutos ou menos seu comércio sai da vitrine mundial. Recarregue para continuar visível.`,
    paused: (m: number) => `Seu comércio está fora da vitrine: restam ${m} minutos (mínimo acima de ${LISTING_PAUSE_MINUTES}). Recarregue e volte automaticamente para a rede mundial TouristTalk.`,
    recharge: "Recarregar minutos",
    terms: "Li e aceito os termos da vitrine: só aparecem comércios com mais de 10 minutos ativos; com 50 minutos recebo alerta e com 10 minutos sou retirado até recarregar.",
    termsLink: "Ver termos",
    termsRequired: "Aceite os termos da vitrine para publicar.",
  },
  en: {
    low: (m: number) => `Heads up: ${m} minutes left. At ${LISTING_PAUSE_MINUTES} minutes or less your business leaves the global showcase. Top up to stay visible.`,
    paused: (m: number) => `Your business is hidden from the showcase: ${m} minutes left (must be above ${LISTING_PAUSE_MINUTES}). Top up to return automatically to the TouristTalk global network.`,
    recharge: "Top up minutes",
    terms: "I accept the showcase terms: only businesses with more than 10 active minutes are listed; I get an alert at 50 minutes and am removed at 10 minutes until I top up.",
    termsLink: "View terms",
    termsRequired: "Accept the showcase terms to publish.",
  },
  es: {
    low: (m: number) => `Atención: quedan ${m} minutos. Con ${LISTING_PAUSE_MINUTES} minutos o menos tu comercio sale de la vitrina mundial. Recarga para seguir visible.`,
    paused: (m: number) => `Tu comercio está fuera de la vitrina: quedan ${m} minutos (mínimo por encima de ${LISTING_PAUSE_MINUTES}). Recarga y vuelve automáticamente a la red mundial TouristTalk.`,
    recharge: "Recargar minutos",
    terms: "Acepto los términos de la vitrina: solo aparecen comercios con más de 10 minutos activos; recibo alerta con 50 minutos y salgo con 10 minutos hasta recargar.",
    termsLink: "Ver términos",
    termsRequired: "Acepta los términos de la vitrina para publicar.",
  },
} as const;

export function listingTexts(lang: Lang) {
  return TEXT[lang];
}
