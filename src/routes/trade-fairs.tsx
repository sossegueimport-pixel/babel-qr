import { createFileRoute, Link } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";

const URL = "https://touristtalk.com.br/trade-fairs";
const TITLE = "Trade show & event translator by QR code — TouristTalk";
const DESC =
  "Talk to foreign buyers and visitors at trade fairs, expos and mega events in 27 languages, including Mandarin. Each person uses their own phone. No app, no interpreter fees, prepaid minutes.";

const USES = [
  { icon: "🏢", title: "Trade show booths", zh: "展会展位", text: "Put a QR code on your counter. Buyers scan with their phone camera or WeChat scanner and talk to your team in their own language." },
  { icon: "🤝", title: "B2B meetings & sourcing", zh: "商务洽谈", text: "Negotiate prices, specs, lead times and samples with suppliers and buyers from China, the Middle East, Europe or the Americas." },
  { icon: "🏟️", title: "Mega events", zh: "大型活动", text: "World Cup, Olympics, Carnival, festivals and congresses: help desks, volunteers and vendors serve visitors from many countries at once." },
  { icon: "🏖️", title: "Small vendors too", zh: "小商户", text: "From the beach kiosk and food truck to a convention centre — the same QR code works for one person or a large team." },
];

const STEPS = [
  "Create a free account and get welcome minutes to test.",
  "Print your multilingual booth display (EN · 中文 · PT · ES) from the dashboard.",
  "Visitors scan, pick their language and talk to an available team member — each on their own phone.",
];

const FAQ = [
  { q: "Do my Chinese buyers need to install an app?", a: "No. It opens in the browser. The WeChat scanner can open the link; if the microphone is blocked inside WeChat, tap “Open in browser”." },
  { q: "Which languages are supported?", a: "27 languages, including Mandarin (Simplified and Traditional), Cantonese, English, Spanish, Arabic, Japanese, Korean, German, French and Portuguese." },
  { q: "How do I pay?", a: "Prepaid minutes only — no subscription. International cards (Visa, Mastercard, Amex and, where available, UnionPay and wallets) in USD/EUR/GBP, or Pix in Brazil." },
  { q: "Does the visitor pay?", a: "No. Visitors and buyers use it for free. Only the business buys minutes." },
];

export const Route = createFileRoute("/trade-fairs")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: "trade show translator, trade fair language barrier, expo interpreter alternative, talk to Chinese buyers, booth translation QR code, multilingual event customer service, 展会翻译, 中文沟通" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_US" },
      { property: "og:locale:alternate", content: "zh_CN" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          name: "TouristTalk for trade fairs and events",
          serviceType: "Multilingual customer service by QR code",
          areaServed: "Worldwide",
          availableLanguage: ["en", "zh-Hans", "zh-Hant", "yue", "pt", "es", "ar", "ja", "ko", "de", "fr"],
          provider: { "@type": "Organization", name: "TouristTalk", url: "https://touristtalk.com.br" },
          url: URL,
          description: DESC,
        }),
      },
    ],
  }),
  component: TradeFairs,
});

function TradeFairs() {
  return (
    <SitePage>
      <section className="mx-auto max-w-4xl px-5 pt-14 pb-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Trade fairs · Expos · Mega events · 展会与活动</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">
          Make your booth multilingual in 60 seconds
        </h1>
        <p lang="zh-Hans" className="mt-3 text-xl font-semibold">扫码即可用中文与我们沟通 — 无需下载应用</p>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
          TouristTalk is a multilingual customer service system by QR code. Foreign buyers and visitors scan with their own
          phone, choose one of 27 languages and talk to your team in real time — no app, no hardware, no interpreter at
          hundreds of dollars a day.
        </p>
        <div className="mt-8 grid gap-3 sm:mx-auto sm:max-w-md sm:grid-cols-2">
          <Link to="/demo" className="btn-base btn-secondary w-full">Try the 30-second demo</Link>
          <Link to="/auth" className="btn-base btn-primary w-full">Create free account</Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-10">
        <h2 className="text-2xl font-bold">Where it works</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {USES.map((u) => (
            <li key={u.title} className="card-soft p-5">
              <p className="text-2xl" aria-hidden>{u.icon}</p>
              <h3 className="mt-2 text-lg font-bold">
                {u.title} <span lang="zh-Hans" className="text-muted-foreground">· {u.zh}</span>
              </h3>
              <p className="mt-1 text-muted-foreground">{u.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-10">
        <h2 className="text-2xl font-bold">How to start</h2>
        <ol className="mt-5 grid gap-3">
          {STEPS.map((s, i) => (
            <li key={s} className="card-soft flex items-center gap-3 p-4">
              <span className="brand-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">{i + 1}</span>
              <span className="font-medium">{s}</span>
            </li>
          ))}
        </ol>
        <div className="card-soft mt-6 p-5">
          <h3 className="font-bold">Your booth display / 展位立牌</h3>
          <ul className="mt-2 grid gap-1 text-sm">
            <li>🇺🇸 Talk to our team in your language — scan here</li>
            <li lang="zh-Hans">🇨🇳 扫码用中文与我们沟通</li>
            <li lang="pt-BR">🇧🇷 Fale conosco no seu idioma — aponte a câmera</li>
            <li lang="es">🇪🇸 Hable con nosotros en su idioma — escanee aquí</li>
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-10">
        <h2 className="text-2xl font-bold">Questions</h2>
        <dl className="mt-5 grid gap-4">
          {FAQ.map((f) => (
            <div key={f.q} className="card-soft p-5">
              <dt className="font-bold">{f.q}</dt>
              <dd className="mt-1 text-muted-foreground">{f.a}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <Link to="/pricing" className="btn-base btn-secondary w-full">Prepaid pricing</Link>
          <Link to="/eventos" className="btn-base btn-secondary w-full">Eventos (PT)</Link>
          <Link to="/auth" className="btn-base btn-primary w-full">Start free</Link>
        </div>
      </section>
    </SitePage>
  );
}
