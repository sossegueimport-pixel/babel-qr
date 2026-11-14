import { createFileRoute } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import { NichePageView } from "@/components/site/NichePage";
import { nicheBySlug, nicheJsonLd } from "@/lib/niches";

const niche = nicheBySlug("hoteis");

const SITE = "https://touristtalk.com.br";
const PAGE_URL = `${SITE}/hoteis`;
const IMAGE_URL = `${SITE}/touristtalk-hotel-multilingual-communication-qr-code-international-guests.jpg`;
const OG_IMAGE_URL = `${SITE}/touristtalk-hotel-multilingual-communication-og.jpg`;
const TITLE = "Comunicação Multilíngue por QR Code para Hotéis e Pousadas — TouristTalk";
const OG_TITLE = "TouristTalk: Comunicação Multilíngue para Hotéis e Turistas Internacionais";
const DESCRIPTION =
  "Atenda hóspedes estrangeiros por QR Code na recepção, restaurante, concierge e quartos, com tradução de voz em tempo real e sem instalar aplicativo.";
const IMAGE_ALT =
  "TouristTalk Multilingual Hotel Communication for International Guests — Reception, Restaurant, Concierge and Guest Rooms";
const CAPTION =
  "QR-code multilingual communication for hotel reception, restaurants, concierge services and guest rooms.";

const AREAS = [
  { t: "Recepção", d: "Check-in, reservas, regras da casa e atendimento a qualquer hora, mesmo sem recepcionista bilíngue." },
  { t: "Restaurantes e bares", d: "Cardápio, alergias, restrições alimentares e pedidos especiais." },
  { t: "Concierge e apoio", d: "Passeios, transporte, bagagem e orientações locais." },
  { t: "Quartos e governança", d: "Toalhas extras, manutenção, serviço de quarto e avisos rápidos." },
];

const INTL = [
  { lang: "en", label: "English", text: "Speak with international guests through a QR code, with real-time voice translation." },
  { lang: "es", label: "Español", text: "Hable con huéspedes internacionales mediante un código QR, con traducción de voz en tiempo real." },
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
      { name: "twitter:image", content: OG_IMAGE_URL },
      { name: "twitter:image:alt", content: IMAGE_ALT },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(nicheJsonLd(niche)) },
      { type: "application/ld+json", children: JSON.stringify(pageJsonLd) },
    ],
  }),
  component: () => (
    <SitePage>
      <NichePageView niche={niche} />
      <section className="mx-auto max-w-6xl px-4 pt-8">
        <figure className="overflow-hidden rounded-2xl border border-border bg-card">
          <img
            src="/touristtalk-hotel-multilingual-communication-qr-code-international-guests.jpg"
            alt={IMAGE_ALT}
            title="TouristTalk Multilingual Hotel Communication for International Guests"
            width={1536}
            height={1024}
            loading="eager"
            fetchPriority="high"
            className="h-auto w-full"
          />
          <figcaption className="px-4 py-3 text-sm text-muted-foreground">
            Comunicação multilíngue por QR Code na recepção, restaurantes, concierge e quartos de hotéis.
          </figcaption>
        </figure>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AREAS.map((a) => (
            <div key={a.t} className="rounded-xl border border-border bg-card p-4">
              <h2 className="font-semibold text-foreground">{a.t}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{a.d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <h2 className="text-xl font-semibold text-foreground">For international hotels</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {INTL.map((i) => (
            <li key={i.lang} lang={i.lang} className="rounded-lg border border-border bg-card p-3 text-sm">
              <strong className="text-foreground">{i.label}:</strong>{" "}
              <span className="text-muted-foreground">{i.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </SitePage>
  ),
});
