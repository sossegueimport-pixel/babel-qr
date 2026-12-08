import { createFileRoute, Link } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import { nicheBySlug, nicheJsonLd } from "@/lib/niches";
import { useI18n } from "@/lib/i18n";
import { track } from "@/lib/analytics";

const baseNiche = nicheBySlug("hoteis");

const SITE = "https://touristtalk.com.br";
const PAGE_URL = `${SITE}/hoteis`;
const IMAGE_URL = `${SITE}/touristtalk-hotel-multilingual-communication-qr-code-international-guests.jpg`;
const OG_IMAGE_URL = `${SITE}/touristtalk-hotel-multilingual-communication-og.jpg`;
const TITLE = "Hotéis, Resorts & Pousadas: Atendimento em 27 Idiomas + Check-in ID Guardian — TouristTalk";
const OG_TITLE = "TouristTalk: Comunicação Multilíngue e Check-in Seguro para Hotéis";
const DESCRIPTION =
  "Atenda hóspedes estrangeiros por QR Code em 27 idiomas na recepção, restaurante, concierge e quartos — integrado ao pré-check-in biométrico, LGPD/PGCC e QR Access do ID Guardian by PagCar.";
const IMAGE_ALT =
  "TouristTalk Multilingual Hotel Communication for International Guests — Reception, Restaurant, Concierge and Guest Rooms";
const CAPTION =
  "QR-code multilingual communication for hotel reception, restaurants, concierge services and guest rooms.";

const HOTEL_PAINS = [
  {
    icon: "⏱️",
    ptTitle: "Filas na recepção e falta de equipe bilíngue",
    enTitle: "Front-desk queues & multilingual staffing gaps",
    ptPain: "Na alta temporada ou madrugada, recepcionistas sem fluência em outros idiomas atrasam o check-in e derrubam avaliações de hóspedes internacionais.",
    enPain: "During peak season or night shifts, language barriers slow down check-in and hurt international guest reviews.",
    ptFix: "QR Code TouristTalk na recepção e nos quartos (27 idiomas em tempo real) + Pré-check-in biométrico 3D pelo celular antes da chegada.",
    enFix: "TouristTalk QR Codes at reception and rooms (27 languages in real time) + 3D biometric pre-check-in before arrival.",
  },
  {
    icon: "💳",
    ptTitle: "No-show, chargeback e reservas com cartão clonado",
    enTitle: "No-shows, chargebacks & cloned-card fraud",
    ptPain: "Fraudes de identidade e disputas de cartão geram prejuízo direto ao hotel por falta de prova forte de quem realizou a hospedagem.",
    enPain: "Identity fraud and card disputes cause direct revenue loss when hotels lack strong cryptographic proof of guest identity.",
    ptFix: "ID Guardian Ouro (Liveness 3D + Documento Oficial) + comprovante imutável IDG_CAPTURE_PROOF e Hash PGCC/GCC.",
    enFix: "ID Guardian Gold (3D Liveness + Official ID) + immutable cryptographic proof and verifiable consent hash.",
  },
  {
    icon: "📄",
    ptTitle: "FNRH em papel e fotos de passaporte fora da LGPD",
    enTitle: "Paper registration forms & privacy-risky ID scans",
    ptPain: "Cópias físicas de RG/passaporte ou fotos trocadas em aplicativos expõem o hotel a vazamentos e multas de proteção de dados.",
    enPain: "Photocopies of passports or ID photos sent over messaging apps expose hotels to data breaches and privacy fines.",
    ptFix: "Validação zero-papel com consentimento granular (LGPD/PGCC) e criptografia pós-quântica (PQC).",
    enFix: "Paperless validation with granular consent (LGPD/GDPR-aligned) and active post-quantum encryption (PQC).",
  },
  {
    icon: "🎟️",
    ptTitle: "Descontrole de terceirizados, eventos e áreas VIP",
    enTitle: "Uncontrolled vendors, events & VIP access",
    ptPain: "Fornecedores, participantes de convenções e visitantes entram sem credencial verificada ou controle de saída.",
    enPain: "Contractors, conference attendees and day visitors enter properties without verified credentials or exit logs.",
    ptFix: "Pass Guardian QR Code Access (1:1 e 1:N) com Anti-Passback, janela de horário e operação Offline.",
    enFix: "Pass Guardian QR Code Access (1:1 & 1:N) with Anti-Passback, time windows and Offline mode.",
  },
];

const AREAS = [
  {
    icon: "🛎️",
    ptT: "Recepção & Check-in",
    enT: "Front Desk & Check-in",
    ptD: "Check-in, regras da estadia e atendimento 24h em 27 idiomas, integrado ao pré-check-in biométrico ID Guardian.",
    enD: "Check-in, stay policies and 24/7 support in 27 languages, paired with ID Guardian biometric pre-check-in.",
  },
  {
    icon: "🍽️",
    ptT: "Restaurantes e Bares",
    enT: "Restaurants & Bars",
    ptD: "Cardápio, alergias, restrições alimentares e pedidos especiais sem compartilhar o celular da equipe.",
    enD: "Menus, allergies, dietary restrictions and special orders without passing staff phones around.",
  },
  {
    icon: "🧭",
    ptT: "Concierge & Passeios",
    enT: "Concierge & Tours",
    ptD: "Transfers, passeios locais, guarda-volumes e recomendações explicadas no idioma nativo do hóspede.",
    enD: "Transfers, local tours, luggage storage and recommendations explained in the guest's native language.",
  },
  {
    icon: "🛏️",
    ptT: "Quartos & Governança",
    enT: "Guest Rooms & Housekeeping",
    ptD: "Um QR por quarto para pedir toalhas, manutenção ou serviço de quarto com identificação automática do apartamento.",
    enD: "One QR per room for towels, maintenance or room service with automatic room-number identification.",
  },
];

const INTL = [
  { lang: "en", label: "English", text: "Speak with international guests through a QR code, with real-time voice translation & safe ID Guardian check-in." },
  { lang: "es", label: "Español", text: "Hable con huéspedes internacionales mediante un código QR, con traducción de voz en tiempo real y check-in seguro." },
  { lang: "it", label: "Italiano", text: "Parla con gli ospiti internazionali tramite un codice QR, con traduzione vocale in tempo reale." },
  { lang: "fr", label: "Français", text: "Parlez avec vos clients internationaux grâce à un QR code, avec traduction vocale en temps réel." },
  { lang: "de", label: "Deutsch", text: "Sprechen Sie mit internationalen Gästen per QR-Code, mit Sprachübersetzung in Echtzeit." },
  { lang: "ru", label: "Русский", text: "Общайтесь с иностранными гостями через QR-код с голосовым переводом в реальном времени." },
  { lang: "zh", label: "中文", text: "通过二维码与国际客人交流，提供实时语音翻译。" },
];

const imageObject = {
  "@type": "ImageObject",
  "@id": `${IMAGE_URL}#image`,
  url: IMAGE_URL,
  contentUrl: IMAGE_URL,
  width: 1536,
  height: 1024,
  caption: CAPTION,
  name: "TouristTalk Multilingual Hotel Communication for International Guests",
};

const pageJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: "pt-BR",
      isPartOf: { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: "TouristTalk" },
      primaryImageOfPage: { "@id": `${IMAGE_URL}#image` },
    },
    imageObject,
  ],
};

export const Route = createFileRoute("/hoteis")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { property: "og:title", content: OG_TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:alt", content: IMAGE_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: OG_TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { property: "twitter:image", content: OG_IMAGE_URL },
      { name: "twitter:image:alt", content: IMAGE_ALT },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(nicheJsonLd(baseNiche)) },
      { type: "application/ld+json", children: JSON.stringify(pageJsonLd) },
    ],
  }),
  component: HotelsPage,
});

function HotelsPage() {
  const { locale, tx } = useI18n();
  const niche = locale === "en" ? { ...baseNiche, ...baseNiche.en } : baseNiche;

  return (
    <SitePage>
      {/* HERO DARK PREMIUM */}
      <section className="hero-dark-gradient border-b border-white/10 text-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-4xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/15 px-3.5 py-1 text-xs font-semibold text-amber-200">
              🏨 {tx("Hotéis, Resorts & Pousadas · Ecossistema ID Guardian + TouristTalk", "Hotels, Resorts & Boutique Inns · ID Guardian + TouristTalk Ecosystem")}
            </span>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight sm:text-5xl">
              {tx(
                "Recepção sem filas, check-in antifraude e atendimento em 27 idiomas por QR Code.",
                "Line-free front desk, fraud-proof check-in & 27-language QR guest service."
              )}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {tx(
                "Coloque QR Codes na recepção, nos quartos, no restaurante e no concierge. Cada hóspede fala no próprio celular sem instalar app — conectado ao pré-check-in biométrico, LGPD/PGCC e QR Access do ID Guardian by PagCar.",
                "Place QR Codes at reception, guest rooms, restaurant and concierge. Every guest speaks on their own phone without downloading an app — connected to ID Guardian by PagCar biometric pre-check-in, privacy consent and QR Access."
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/auth"
                className="btn-base btn-primary px-7"
                onClick={() => track("qr_creation_start", { from: "hotels_hero" })}
              >
                {tx("Criar QR Code do hotel grátis", "Create hotel QR Code free")}
              </Link>
              <a
                href="https://id-guardian.abacatedossantos.workers.dev/hotelaria"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-base border border-emerald-400/40 bg-emerald-500/15 px-6 text-emerald-100 hover:bg-emerald-500/25"
              >
                🛡️ {tx("Conhecer ID Guardian Hotelaria", "Explore ID Guardian Hospitality")}
              </a>
              <Link to="/demo" className="btn-base border border-white/25 bg-white/10 px-6 text-white hover:bg-white/15">
                {tx("Testar tradução ao vivo", "Try live translation")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* DORES CRÍTICAS DA HOTELARIA + SOLUÇÃO */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="max-w-3xl">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-primary">
            {tx("Operação hoteleira sem gargalos", "Frictionless hotel operations")}
          </p>
          <h2 className="mt-2 text-3xl font-extrabold">
            {tx("As 4 maiores dores de hotéis e pousadas — resolvidas em um único fluxo", "The 4 biggest hotel pain points — solved in one unified flow")}
          </h2>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {HOTEL_PAINS.map((p) => (
            <article key={p.ptTitle} className="card-soft flex flex-col p-6">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="text-2xl">{p.icon}</span>
                <h3 className="text-lg font-bold">{tx(p.ptTitle, p.enTitle)}</h3>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{tx(p.ptPain, p.enPain)}</p>
              <div className="mt-4 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-sm">
                <strong className="text-primary">{tx("Solução integrada:", "Integrated solution:")}</strong>{" "}
                <span className="text-foreground">{tx(p.ptFix, p.enFix)}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* IMAGEM OFICIAL + 4 ÁREAS DO HOTEL */}
      <section className="border-y border-border/60 bg-muted/35">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-2xl font-extrabold sm:text-3xl">
            {tx("Um QR Code para cada ponto de contato do hotel", "One QR Code for every hotel touchpoint")}
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AREAS.map((a) => (
              <div key={a.ptT} className="card-soft p-5">
                <span aria-hidden="true" className="text-2xl">{a.icon}</span>
                <h3 className="mt-3 font-bold text-foreground">{tx(a.ptT, a.enT)}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{tx(a.ptD, a.enD)}</p>
              </div>
            ))}
          </div>

          <figure className="mt-8 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <img
              src="/touristtalk-hotel-multilingual-communication-qr-code-international-guests.jpg"
              alt={IMAGE_ALT}
              title="TouristTalk Multilingual Hotel Communication for International Guests"
              width={1536}
              height={1024}
              loading="lazy"
              className="h-auto w-full"
            />
            <figcaption className="px-5 py-3 text-sm text-muted-foreground">
              {tx(
                "Comunicação multilíngue por QR Code na recepção, restaurantes, concierge e quartos de hotéis — integrado ao ecossistema ID Guardian.",
                "QR-code multilingual communication across hotel reception, restaurants, concierge and guest rooms — integrated with the ID Guardian ecosystem."
              )}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* FOR INTERNATIONAL HOTELS (7 IDIOMAS) */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-2xl font-extrabold text-foreground">
          {tx("Para hotéis que recebem o mundo (27 idiomas ao vivo)", "For international hotels (27 live languages)")}
        </h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {INTL.map((i) => (
            <li key={i.lang} lang={i.lang} className="card-soft p-4 text-sm">
              <strong className="text-foreground">{i.label}:</strong>{" "}
              <span className="text-muted-foreground">{i.text}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ BILÍNGUE */}
      <section className="border-t border-border/60 bg-muted/35">
        <div className="mx-auto max-w-4xl px-5 py-16">
          <h2 className="text-2xl font-extrabold sm:text-3xl">{tx("Perguntas frequentes para Hotéis e Pousadas", "Frequently asked questions for Hotels & Inns")}</h2>
          <dl className="mt-6 grid gap-4">
            {niche.faq.map((f) => (
              <div key={f.q} className="card-soft p-5">
                <dt className="font-bold">{f.q}</dt>
                <dd className="mt-2 text-sm text-muted-foreground">{f.a}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/auth" className="btn-base btn-primary px-7">
              {tx("Criar conta grátis do hotel", "Create free hotel account")}
            </Link>
            <a
              href="https://id-guardian.abacatedossantos.workers.dev/hotelaria"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-base btn-secondary px-7"
            >
              🛡️ {tx("Integrar Pré-Check-in ID Guardian", "Integrate ID Guardian Pre-Check-in")}
            </a>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
