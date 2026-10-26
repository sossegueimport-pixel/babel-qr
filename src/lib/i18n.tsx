import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type SiteLocale = "pt-BR" | "en";

/** Idiomas do site público. Arquitetura pronta para es/fr/de/it: basta adicionar o dicionário. */
export const SITE_LOCALES: { code: SiteLocale; label: string; flag: string }[] = [
  { code: "pt-BR", label: "Português", flag: "🇧🇷" },
  { code: "en", label: "English", flag: "🇺🇸" },
];

const STORAGE_KEY = "tg.locale";

type Dict = Record<string, string>;

const pt: Dict = {
  "nav.how": "Como funciona",
  "nav.business": "Para o seu negócio",
  "nav.travelers": "Para turistas",
  "nav.pricing": "Planos",
  "nav.login": "Entrar",
  "nav.cta": "Criar conta grátis",

  "hero.title": "Fale com qualquer pessoa. Em qualquer idioma.",
  "hero.subtitle":
    "Um simples QR Code transforma seu negócio em um ponto de atendimento multilíngue.",
  "hero.ctaMerchant": "CRIAR MEU QR CODE",
  "hero.ctaTourist": "SOU TURISTA",
  "hero.badge": "Um QR Code. Todos os idiomas.",

  "pitch.title": "Seu negócio não precisa falar todas as línguas do mundo.",
  "pitch.body": "Basta oferecer uma maneira para que seus clientes sejam compreendidos.",

  "demo.title": "Experimente agora",
  "demo.body": "Abra a demonstração, escolha um idioma e fale. Sem cadastro, sem cobrança.",
  "demo.cta": "EXPERIMENTE AGORA",

  "how.title": "Como funciona",
  "how.1.t": "Crie seu QR Code",
  "how.1.d": "Cadastre seu estabelecimento e gere o código em minutos.",
  "how.2.t": "Coloque no seu estabelecimento",
  "how.2.d": "Imprima e posicione na mesa, balcão ou recepção.",
  "how.3.t": "O turista escaneia",
  "how.3.d": "Sem app, sem cadastro, sem cartão.",
  "how.4.t": "O idioma é detectado",
  "how.4.d": "O celular do visitante sugere o idioma automaticamente.",
  "how.5.t": "Cada pessoa fala seu idioma",
  "how.5.d": "Você fala português, ele fala o idioma dele.",
  "how.6.t": "A tradução acontece em tempo real",
  "how.6.d": "Voz traduzida na hora, sem gravar áudio nem transcrição.",

  "segments.title": "Feito para o turismo. Pronto para qualquer negócio.",
  "segments.list":
    "Hotéis|Restaurantes|Lanchonetes|Quiosques|Comércio de praia|Ambulantes|Locadoras|Guias turísticos|Motoristas|Excursões|Museus|Eventos|Feiras|Lojas|Serviços públicos|Atendimento ao turista",

  "traveler.title": "Está viajando?",
  "traveler.body": "Não se preocupe com o idioma.",
  "traveler.steps": "ESCANEIE|FALE|OUÇA",
  "traveler.free": "Sem cadastro. Sem download obrigatório. Sem cartão. Sem cobrança.",

  "merchant.title": "Transforme seu atendimento",
  "merchant.steps": "Cadastre-se|Escolha seu plano|Pague|Crie seu QR|Imprima|Comece a atender",
  "merchant.cta": "COMEÇAR AGORA",

  "pricing.title": "Planos",
  "pricing.subtitle": "O comerciante paga. O turista nunca paga.",
  "pricing.perMonth": "/mês",
  "pricing.minutes": "minutos por mês",
  "pricing.daily": "minutos por dia",
  "pricing.session": "min por sessão",
  "pricing.concurrent": "sessões simultâneas",
  "pricing.cta": "Comprar minutos",
  "pricing.country": "País de cobrança",
  "pricing.loading": "Carregando planos…",
  "pricing.empty": "Nenhum plano disponível para este país ainda.",

  "footer.product": "Produto",
  "footer.company": "Empresa",
  "footer.legal": "Jurídico",
  "footer.rights": "Todos os direitos reservados.",
  "footer.tagline": "Um QR Code. Todos os idiomas.",

  "banner.beta.message":
    "Ainda estamos em testes. Encontrou algo ou tem dúvidas? Envie um e-mail para",
  "banner.beta.cta": "contato@pagcar.com.br",
  "banner.beta.close": "Fechar aviso",

  "page.about.title": "Sobre o TouristTalk",
  "page.about.body":
    "TouristTalk é a plataforma de tradução em tempo real da PagCar. Nossa missão é remover a barreira do idioma do atendimento presencial — sem complexidade para o comerciante e sem nenhum atrito para o turista.",
  "page.contact.title": "Contato",
  "page.contact.body": "Fale com a nossa equipe. Respondemos em até 1 dia útil.",
  "page.privacy.title": "Privacidade",
  "page.terms.title": "Termos de uso",
};

const en: Dict = {
  "nav.how": "How it works",
  "nav.business": "For business",
  "nav.travelers": "For travelers",
  "nav.pricing": "Pricing",
  "nav.login": "Log in",
  "nav.cta": "Create free account",

  "hero.title": "Speak with anyone. In any language.",
  "hero.subtitle": "One simple QR Code turns your business into a multilingual point of service.",
  "hero.ctaMerchant": "CREATE MY QR CODE",
  "hero.ctaTourist": "I'M A TRAVELER",
  "hero.badge": "One QR Code. Every language.",

  "pitch.title": "Your business doesn't need to speak every language in the world.",
  "pitch.body": "It just needs to make every customer feel understood.",

  "demo.title": "Try it now",
  "demo.body": "Open the demo, pick a language and speak. No sign-up, no charge.",
  "demo.cta": "TRY IT NOW",

  "how.title": "How it works",
  "how.1.t": "Create your QR Code",
  "how.1.d": "Register your business and generate the code in minutes.",
  "how.2.t": "Place it in your venue",
  "how.2.d": "Print it and put it on the table, counter or front desk.",
  "how.3.t": "The traveler scans it",
  "how.3.d": "No app, no sign-up, no card.",
  "how.4.t": "The language is detected",
  "how.4.d": "The visitor's phone suggests the language automatically.",
  "how.5.t": "Everyone speaks their own language",
  "how.5.d": "You speak yours, they speak theirs.",
  "how.6.t": "Translation happens in real time",
  "how.6.d": "Spoken translation instantly — no audio or transcript stored.",

  "segments.title": "Built for tourism. Ready for any business.",
  "segments.list":
    "Hotels|Restaurants|Snack bars|Kiosks|Beach vendors|Street vendors|Car rentals|Tour guides|Drivers|Excursions|Museums|Events|Fairs|Shops|Public services|Tourist info",

  "traveler.title": "Traveling?",
  "traveler.body": "Don't worry about the language.",
  "traveler.steps": "SCAN|SPEAK|LISTEN",
  "traveler.free": "No sign-up. No mandatory download. No card. No charge.",

  "merchant.title": "Transform your service",
  "merchant.steps": "Sign up|Choose a plan|Pay|Create your QR|Print it|Start serving",
  "merchant.cta": "GET STARTED",

  "pricing.title": "Pricing",
  "pricing.subtitle": "Merchants pay. Travelers never do.",
  "pricing.perMonth": "/month",
  "pricing.minutes": "minutes per month",
  "pricing.daily": "minutes per day",
  "pricing.session": "min per session",
  "pricing.concurrent": "concurrent sessions",
  "pricing.cta": "Buy minutes",
  "pricing.country": "Billing country",
  "pricing.loading": "Loading plans…",
  "pricing.empty": "No plans available for this country yet.",

  "footer.product": "Product",
  "footer.company": "Company",
  "footer.legal": "Legal",
  "footer.rights": "All rights reserved.",
  "footer.tagline": "One QR Code. Every language.",

  "banner.beta.message":
    "We're still in testing. Found something or have questions? Send an email to",
  "banner.beta.cta": "contato@pagcar.com.br",
  "banner.beta.close": "Dismiss notice",

  "page.about.title": "About TouristTalk",
  "page.about.body":
    "TouristTalk is PagCar's real-time translation platform. Our mission is to remove the language barrier from in-person service — with no complexity for the merchant and zero friction for the traveler.",
  "page.contact.title": "Contact",
  "page.contact.body": "Talk to our team. We reply within one business day.",
  "page.privacy.title": "Privacy",
  "page.terms.title": "Terms of service",
};

const DICTS: Record<SiteLocale, Dict> = { "pt-BR": pt, en };

export function detectLocale(): SiteLocale {
  if (typeof navigator === "undefined") return "pt-BR";
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of langs) {
    const l = (raw || "").toLowerCase();
    if (l.startsWith("pt")) return "pt-BR";
    if (l.startsWith("en")) return "en";
  }
  return "en";
}

interface I18nValue {
  locale: SiteLocale;
  setLocale: (l: SiteLocale) => void;
  t: (key: string) => string;
  list: (key: string) => string[];
  /** Texto inline bilíngue: devolve `en` quando o site está em inglês. */
  tx: (pt: string, en: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  // SSR renders pt-BR; o idioma real é aplicado após hidratação para evitar mismatch.
  const [locale, setLocaleState] = useState<SiteLocale>("pt-BR");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as SiteLocale | null;
    const next = stored && DICTS[stored] ? stored : detectLocale();
    setLocaleState(next);
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: SiteLocale) => {
    setLocaleState(l);
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* storage indisponível */
    }
  }, []);

  const value = useMemo<I18nValue>(() => {
    const dict = DICTS[locale] ?? pt;
    const t = (key: string) => dict[key] ?? DICTS["pt-BR"][key] ?? key;
    return {
      locale,
      setLocale,
      t,
      list: (key: string) => t(key).split("|"),
      tx: (ptText: string, enText: string) => (locale === "en" ? enText : ptText),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n precisa estar dentro de I18nProvider");
  return ctx;
}
