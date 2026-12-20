import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";
import { DEVICE_COMPARISON, NICHES } from "@/lib/niches";
import { listPlansForCountry } from "@/lib/billing.functions";
import { track } from "@/lib/analytics";
import { InstallButton } from "@/components/pwa/InstallPwa";
import { TouristFreeDemo } from "@/components/site/TouristFreeDemo";
import { CategoryPositioning } from "@/components/site/CategoryPositioning";
import { SITE_ORIGIN } from "@/lib/content/registry";
import { siteEntityGraph } from "@/lib/seo/entity";

const title = "TouristTalk — Atendimento Multilíngue por QR Code (27 Idiomas) · Ecossistema ID Guardian";
const description =
  "Atenda hóspedes e turistas estrangeiros em 27 idiomas por QR Code sem instalar app — integrado ao ID Guardian by PagCar para check-in seguro em Airbnb, hotéis, restaurantes e turismo.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_ORIGIN}/` },
      { property: "og:image", content: `${SITE_ORIGIN}/touristtalk-real-time-travel-translator-og.jpg` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:alt", content: "TouristTalk — tradução em tempo real por QR Code para turismo e hotelaria no mundo todo" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `${SITE_ORIGIN}/touristtalk-real-time-travel-translator-og.jpg` },
    ],
    links: [
      { rel: "canonical", href: `${SITE_ORIGIN}/` },
      { rel: "alternate", hrefLang: "pt-BR", href: `${SITE_ORIGIN}/` },
      { rel: "alternate", hrefLang: "en", href: `${SITE_ORIGIN}/for-travelers` },
      { rel: "alternate", hrefLang: "es", href: `${SITE_ORIGIN}/comunicarse` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE_ORIGIN}/` },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            ...siteEntityGraph(),
            {
              "@type": "ItemList",
              name: "Segmentos atendidos pelo TouristTalk",
              itemListElement: NICHES.map((n, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: n.title,
                url: `${SITE_ORIGIN}${n.route}`,
              })),
            },
          ],
        }),
      },
    ],
  }),
  component: Index,
});

const STEPS = [
  { n: 1, t: "O visitante escaneia o QR Code", d: "No quarto, imóvel Airbnb, recepção, mesa ou balcão. Sem app e sem cadastro.", te: "The guest scans the QR Code", de: "In the room, Airbnb rental, front desk or table. No app and no sign-up." },
  { n: 2, t: "Escolhe o idioma dele (27 opções)", d: "O navegador já sugere o idioma nativo automaticamente.", te: "Picks their language (27 options)", de: "The browser automatically suggests their native language." },
  { n: 3, t: "Sua equipe recebe o chamado", d: "No celular ou computador — presencialmente ou à distância, com fila organizada.", te: "Your team accepts the request", de: "On phone or desktop — on-site or remotely, with an organized queue." },
  { n: 4, t: "Voz e texto em tempo real", d: "Cada pessoa fala e ouve no próprio idioma, sem passar o celular de mão em mão.", te: "Real-time voice & text", de: "Each person speaks and hears their own language, without sharing phones." },
];

const COMPARISON_EN: Record<string, string> = {
  "Aparelho usado": "Device used", "📱 Smartphone que já existe": "📱 The smartphone you already have",
  "Equipamento dedicado": "Dedicated device", "Compra de dispositivo": "Device purchase",
  "Não necessária": "Not required", "Necessária": "Required", "Carregar equipamento": "Carry equipment",
  "Não": "No", "Sim": "Yes", "Compartilhar aparelho": "Share the device", "Normalmente sim": "Usually yes",
  "Cada pessoa com seu dispositivo": "Each person on their own device", "QR Code no estabelecimento": "QR Code at the venue",
  "Atendimento direcionado à equipe": "Calls routed to the team", "Visitante paga": "Visitor pays",
  "Depende": "Depends", "Tradução em tempo real": "Real-time translation",
};

const NICHE_CARD_EN: Record<string, { t: string; b: string; c: string }> = {
  airbnb: { t: "Airbnb & vacation rentals", b: "Safe self check-in, bilateral fraud shield + remote 27-language guest support.", c: "See Airbnb & rentals" },
  hoteis: { t: "Hotels, resorts & inns", b: "Reception, rooms, concierge and restaurant serving global guests with zero lines.", c: "See for hotels" },
  restaurantes: { t: "Restaurants & bars", b: "Welcome, explain menus, allergies and payment in the guest's native language.", c: "See for restaurants" },
  quiosques: { t: "Kiosks & beach vendors", b: "Serve international tourists on the beach or at the stand with just a QR Code.", c: "See for kiosks" },
  receptivos: { t: "Tours & local operators", b: "Guides and tour operators talking to groups from any country.", c: "See for tours" },
  transporte: { t: "Transport & drivers", b: "Drivers and transfers understanding passengers from anywhere.", c: "See for transport" },
  lojas: { t: "Shops & retail", b: "Sell to foreign customers explaining products, sizes and prices.", c: "See for shops" },
  eventos: { t: "Events & trade fairs", b: "Booths, fairs and events serving international visitors.", c: "See for events" },
};

function money(cents: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

function Index() {
  const { locale, tx } = useI18n();
  const fetchPlans = useServerFn(listPlansForCountry);

  useEffect(() => {
    track("home_view");
  }, []);

  const { data } = useQuery({
    queryKey: ["public-plans", "BR"],
    queryFn: () => fetchPlans({ data: { country: "BR" } }),
  });

  const packs = (data?.plans ?? []).filter((p) => p.kind === "pass");
  const pack = packs.slice().sort((a, b) => a.amountCents - b.amountCents)[0];

  useEffect(() => {
    if (pack) track("pricing_view", { surface: "home" });
  }, [pack]);

  return (
    <SitePage>
      {/* HERO DARK PREMIUM */}
      <section className="hero-dark-gradient relative overflow-hidden border-b border-white/10 text-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-22">
          <div className="mx-auto max-w-4xl text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold tracking-wide text-emerald-200 sm:text-sm">
              <span>🌍 {tx("27 Idiomas em Tempo Real", "27 Languages in Real Time")}</span>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span>🛡️ {tx("Integrado ao ID Guardian by PagCar", "Integrated with ID Guardian by PagCar")}</span>
            </div>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {tx(
                "Atendimento multilíngue por QR Code — conectado à identidade digital e check-in seguro.",
                "Multilingual QR Code guest service — connected to digital identity & safe check-in."
              )}
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {tx(
                "Seu hóspede ou turista escaneia o QR Code e conversa por voz em 27 idiomas no próprio celular — sem app, sem cadastro e grátis para o visitante. Combine com o ID Guardian by PagCar como camada de proteção para ajudar a evitar golpes em Airbnb, hotéis e recepções.",
                "Your guest or traveler scans a QR Code and speaks by voice in 27 languages on their own phone — no app, no sign-up, free for visitors. Pair with ID Guardian by PagCar as a protection layer to help prevent scams in Airbnb rentals, hotels and front desks."
              )}
            </p>

            <div className="mx-auto mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/auth"
                className="btn-base btn-primary px-7"
                onClick={() => track("hero_cta_click", { cta: "create_qr" })}
              >
                {tx("Criar conta grátis", "Create free account")}
              </Link>
              <Link
                to="/demo"
                className="btn-base border border-white/25 bg-white/10 px-7 text-white backdrop-blur hover:bg-white/15"
                onClick={() => {
                  track("hero_cta_click", { cta: "demo" });
                  track("demo_click", { surface: "hero" });
                }}
              >
                {tx("Experimentar ao vivo", "Try live demo")}
              </Link>
              <a
                href="/api/auth/id-guardian/start"
                className="btn-base border border-emerald-400/40 bg-emerald-500/15 px-6 text-emerald-100 hover:bg-emerald-500/25"
              >
                🛡️ {tx("Entrar com ID Guardian", "Sign in with ID Guardian")}
              </a>
            </div>

            <ul className="mx-auto mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-300 sm:text-sm">
              <li>✓ {tx("Cadastro grátis, sem cartão · QR Code liberado com pacote de minutos", "Free sign-up, no card · QR Code unlocked with a minute pack")}</li>
              <li>✓ {tx("Cada pessoa no próprio celular", "Everyone on their own phone")}</li>
              <li>✓ {tx("Presencial ou remoto (24h)", "On-site or remote")}</li>
              <li>✓ {tx("Grátis para o turista", "Free for travelers")}</li>
            </ul>
          </div>

          {/* 4 CARDS DE ENTRADA RÁPIDA NO HERO */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {([
              {
                to: "/airbnb",
                icon: "🏡",
                badge: tx("Destaque · Temporada", "Featured · Rentals"),
                t: tx("Airbnb & Temporada", "Airbnb & Vacation Rentals"),
                d: tx("Self check-in seguro, combate a fraudes reais e atendimento remoto em 27 idiomas.", "Safe self check-in, real-world fraud shield & remote 27-language support."),
              },
              {
                to: "/hoteis",
                icon: "🏨",
                badge: tx("Destaque · Hotelaria", "Featured · Hospitality"),
                t: tx("Hotéis & Resorts", "Hotels & Resorts"),
                d: tx("QR na recepção, quartos, restaurante e concierge + pré-check-in sem filas.", "QR at front desk, rooms, restaurant & concierge + line-free pre-check-in."),
              },
              {
                to: "/restaurantes",
                icon: "🍽️",
                badge: tx("Gastronomia", "Dining"),
                t: tx("Restaurantes & Quiosques", "Restaurants & Kiosks"),
                d: tx("QR na mesa ou balcão: explique cardápio, alergias e conta sem compartilhar aparelho.", "QR at the table or counter: explain menus, allergies & bills without sharing phones."),
              },
              {
                to: "/for-travelers",
                icon: "🎒",
                badge: tx("100% Grátis", "100% Free"),
                t: tx("Para Viajantes", "For Travelers"),
                d: tx("Seu QR de bolso em 27 idiomas, Modo Viagem offline e Vitrine de locais preparados.", "Your pocket QR in 27 languages, offline Travel Mode & global Directory."),
              },
            ] as const).map((c) => (
              <Link
                key={c.to}
                to={c.to}
                className="card-glass-dark group flex flex-col p-5 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-400/50 hover:bg-white/10"
              >
                <div className="flex items-center justify-between gap-2">
                  <span aria-hidden="true" className="text-2xl">{c.icon}</span>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                    {c.badge}
                  </span>
                </div>
                <p className="mt-3 font-display text-base font-bold text-white">{c.t}</p>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-300">{c.d}</p>
                <span className="mt-4 inline-flex items-center text-sm font-semibold text-emerald-300 group-hover:underline">
                  {tx("Explorar solução →", "Explore solution →")}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* DESTAQUE ESTRATÉGICO: AIRBNB + HOTÉIS + ECOSSISTEMA ID GUARDIAN */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-primary">
            {tx("Comunicação multilíngue + Camada de proteção contra golpes", "Multilingual communication + Anti-scam protection layer")}
          </p>
          <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            {tx("O ecossistema completo para quem recebe hóspedes do mundo todo", "The complete ecosystem for hosting guests from around the world")}
          </h2>
          <p className="mt-3 text-muted-foreground">
            {tx(
              "O TouristTalk resolve a barreira do idioma em 27 línguas. Integrado ao ID Guardian by PagCar, sua operação também blinda o check-in, a portaria e a confiança entre anfitriões, hotéis e hóspedes.",
              "TouristTalk removes the language barrier across 27 languages. Integrated with ID Guardian by PagCar, your operation also secures check-in, access control and mutual trust for hosts, hotels and guests."
            )}
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* CARD AIRBNB */}
          <article className="card-soft flex flex-col justify-between border-t-4 border-t-primary p-7 hover:shadow-lg">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                  🏡 {tx("Airbnb, Superhosts & Administradoras", "Airbnb, Superhosts & Property Managers")}
                </span>
                <span className="text-xs font-semibold text-muted-foreground">
                  {tx("Proteção Bilateral", "Bilateral Protection")}
                </span>
              </div>
              <h3 className="mt-4 text-2xl font-extrabold">
                {tx("Self check-in blindado + suporte remoto em 27 idiomas", "Secured self check-in + remote support in 27 languages")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {tx(
                  "Enfrente os golpes reais do mercado de temporada — contas roubadas, fazendas clandestinas de criptomoedas, festas, chargebacks, anúncios falsos e câmeras ocultas — enquanto atende hóspedes estrangeiros de casa pelo QR Code do imóvel.",
                  "Counter real short-term rental threats — stolen accounts, illegal crypto-mining rigs, unauthorized parties, chargebacks, fake listings and hidden cameras — while supporting foreign guests remotely via an in-property QR Code."
                )}
              </p>
              <ul className="mt-4 grid gap-2 text-sm text-foreground">
                <li>✓ {tx("Pré-check-in biométrico 3D + QR na portaria do condomínio (ID Guardian)", "3D biometric pre-check-in + condo gate QR (ID Guardian)")}</li>
                <li>✓ {tx("QR Code no imóvel para dúvidas de fechadura, Wi-Fi e regras em 27 idiomas", "In-property QR Code for smart locks, Wi-Fi & rules in 27 languages")}</li>
                <li>✓ {tx("Zero foto de RG/CNH no WhatsApp (conformidade LGPD / Hash PGCC)", "Zero ID photos on WhatsApp (privacy & verifiable consent hash)")}</li>
              </ul>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/airbnb" className="btn-base btn-primary flex-1 text-sm">
                {tx("Ver página completa de Airbnb →", "Explore full Airbnb page →")}
              </Link>
              <Link to="/auth" className="btn-base btn-secondary text-sm">
                {tx("Criar QR grátis", "Create free QR")}
              </Link>
            </div>
          </article>

          {/* CARD HOTÉIS */}
          <article className="card-soft flex flex-col justify-between border-t-4 border-t-amber-500 p-7 hover:shadow-lg">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
                  🏨 {tx("Hotéis, Resorts & Pousadas", "Hotels, Resorts & Boutique Inns")}
                </span>
                <span className="text-xs font-semibold text-muted-foreground">
                  {tx("Operação 24/7", "24/7 Operations")}
                </span>
              </div>
              <h3 className="mt-4 text-2xl font-extrabold">
                {tx("Recepção sem filas, equipe unificada e hóspedes 5 estrelas", "Line-free front desk, unified staff & 5-star international stays")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {tx(
                  "Coloque um QR Code na recepção, em cada quarto, no restaurante e no concierge. Sua equipe atende múltiplos turistas ao mesmo tempo sem precisar de recepcionistas poliglotas — integrado ao pré-check-in biométrico e QR Access do ID Guardian.",
                  "Place a QR Code at reception, every room, restaurant and concierge. Your staff serves multiple international guests simultaneously without hiring multilingual desks — paired with ID Guardian biometric pre-check-in & QR Access."
                )}
              </p>
              <ul className="mt-4 grid gap-2 text-sm text-foreground">
                <li>✓ {tx("Fila inteligente por ponto (quarto, recepção, restaurante, concierge)", "Smart queue by service point (room, front desk, restaurant, concierge)")}</li>
                <li>✓ {tx("Redução de no-show, chargeback e filas na alta temporada (ID Guardian)", "Cut no-shows, chargebacks & peak-season queues (ID Guardian)")}</li>
                <li>✓ {tx("Credenciais QR para terceirizados, eventos e áreas VIP", "QR credentials for staff, vendors, events & VIP areas")}</li>
              </ul>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/hoteis" className="btn-base btn-primary flex-1 text-sm">
                {tx("Ver página completa de Hotéis →", "Explore full Hotels page →")}
              </Link>
              <a
                href="https://id-guardian.abacatedossantos.workers.dev/hotelaria"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-base btn-secondary text-sm"
              >
                🛡️ {tx("Conhecer ID Guardian", "Meet ID Guardian")}
              </a>
            </div>
          </article>
        </div>
      </section>

      {/* DEMO INTERATIVA */}
      <TouristFreeDemo surface="home" />

      {/* COMO FUNCIONA EM 4 PASSOS */}
      <section className="border-y border-border/60 bg-muted/40">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-display text-xs font-bold uppercase tracking-widest text-primary">
              {tx("Simples para o hóspede, poderoso para sua equipe", "Effortless for guests, powerful for staff")}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
              {tx("Como funciona em 4 passos", "How it works in 4 steps")}
            </h2>
          </div>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <li key={s.n} className="card-soft p-6 hover:-translate-y-0.5 hover:border-primary/50">
                <span className="brand-gradient inline-flex h-10 w-10 items-center justify-center rounded-xl font-display text-base font-extrabold text-primary-foreground shadow-sm">
                  {s.n}
                </span>
                <h3 className="mt-4 text-lg font-bold">{tx(s.t, s.te)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tx(s.d, s.de)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 text-center">
            <Link to="/how-it-works" className="text-sm font-semibold text-primary underline underline-offset-4">
              {tx("Ver o fluxo completo de atendimento local e remoto →", "See the full on-site & remote service workflow →")}
            </Link>
          </div>
        </div>
      </section>

      {/* VIAJANTE + COMÉRCIO */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-6 md:grid-cols-2">
          <article className="card-soft border-2 border-primary/80 p-7">
            <p aria-hidden="true" className="text-3xl">🎒</p>
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-primary">{tx("Para o viajante", "For travelers")}</p>
            <h2 className="mt-1 text-2xl font-extrabold">{tx("Sua voz em 27 idiomas, do aeroporto à farmácia", "Your voice in 27 languages, from airports to pharmacies")}</h2>
            <ul className="mt-4 grid gap-3 text-sm text-muted-foreground">
              <li><strong className="text-foreground">{tx("Seu próprio QR Code no bolso:", "Your own QR Code in your pocket:")}</strong> {tx("mostre na tela para o motorista, garçom, recepcionista ou médico escanear e falar com você no idioma dele.", "show it on your phone so a driver, waiter, receptionist or doctor scans it and talks to you in their language.")}</li>
              <li><strong className="text-foreground">{tx("Ao vivo ou sem internet:", "Live or offline:")}</strong> {tx("use o Intérprete de Bolso em tempo real ou suas diárias offline de emergência quando o sinal cair.", "use the Pocket Interpreter in real time or your emergency offline passes when the signal drops.")}</li>
              <li><strong className="text-foreground">{tx("Vitrine de locais preparados:", "Directory of welcoming places:")}</strong> {tx("encontre hotéis, restaurantes e passeios que já falam seu idioma no destino.", "find hotels, restaurants and tours already speaking your language at your destination.")}</li>
            </ul>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link to="/auth" className="btn-base btn-primary w-full text-sm" onClick={() => track("hero_cta_click", { cta: "traveler_qr" })}>
                {tx("Criar meu QR grátis", "Create free QR")}
              </Link>
              <Link to="/vitrine" className="btn-base btn-secondary w-full text-sm" onClick={() => track("hero_cta_click", { cta: "traveler_directory" })}>
                {tx("Ver a Vitrine", "Explore Directory")}
              </Link>
            </div>
          </article>

          <article className="card-soft p-7">
            <p aria-hidden="true" className="text-3xl">🏢</p>
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-primary">{tx("Para empresas e equipes", "For businesses & teams")}</p>
            <h2 className="mt-1 text-2xl font-extrabold">{tx("Atenda o mundo sem comprar equipamentos nem contratar intérpretes", "Serve the world without buying hardware or hiring interpreters")}</h2>
            <ul className="mt-4 grid gap-3 text-sm text-muted-foreground">
              <li><strong className="text-foreground">{tx("Múltiplos pontos com fila organizada:", "Multiple service points with smart queues:")}</strong> {tx("cada quarto, imóvel, mesa ou balcão gera seu QR Code próprio.", "every room, rental, table or counter gets its own QR Code.")}</li>
              <li><strong className="text-foreground">{tx("Login único (SSO) e Partner API:", "Single Sign-On (SSO) & Partner API:")}</strong> {tx("conecte diretamente ao painel empresarial do ID Guardian by PagCar.", "connects natively to the ID Guardian by PagCar enterprise hub.")}</li>
              <li><strong className="text-foreground">{tx("Sem mensalidade obrigatória:", "No mandatory subscription:")}</strong> {tx("compre minutos pré-pagos e use quando precisar; o visitante nunca paga.", "buy prepaid minutes and use them anytime; visitors never pay.")}</li>
            </ul>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link to="/solucoes" className="btn-base btn-primary w-full text-sm">{tx("Ver todos os segmentos", "See all industries")}</Link>
              <InstallButton
                surface="home_no_app_block"
                label={tx("Instalar app da equipe", "Install staff app")}
                className="btn-base btn-secondary w-full text-sm"
              />
            </div>
          </article>
        </div>
      </section>

      {/* IMAGEM GLOBAL */}
      <section className="border-y border-border/60 bg-muted/30">
        <figure className="mx-auto max-w-5xl px-5 py-12">
          <img
            src="/touristtalk-real-time-travel-translator-worldwide.jpg"
            alt="TouristTalk: tradução em tempo real por QR Code em viagens, hotéis, Airbnb, transporte, passeios, restaurantes e eventos"
            title="TouristTalk — Real-time travel translator worldwide"
            width={1536}
            height={1024}
            loading="lazy"
            className="h-auto w-full rounded-2xl border border-border/70 shadow-md"
          />
          <figcaption className="mt-3 text-center text-sm text-muted-foreground">
            {tx("Conectando pessoas sem barreiras em 27 idiomas: voz, texto e foto em tempo real, cada um no próprio celular.", "Connecting people without borders across 27 languages: real-time voice, text and photo, each on their own phone.")}
          </figcaption>
        </figure>
      </section>

      {/* CATEGORIA */}
      <CategoryPositioning />

      {/* TODOS OS 8 SEGMENTOS */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-extrabold sm:text-4xl">
          {tx("Feito para todos os setores do turismo e comércio", "Built for every tourism & hospitality sector")}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
          {tx("Escolha o seu segmento e veja os fluxos práticos de atendimento e segurança.", "Pick your industry and see practical service and security workflows.")}
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NICHES.map((n) => (
            <li key={n.slug}>
              <Link
                to={n.route}
                onClick={() => track("segment_click", { segment: n.slug, from: "home" })}
                className="card-soft flex h-full flex-col p-5 hover:-translate-y-0.5 hover:border-primary"
              >
                <span aria-hidden="true" className="text-3xl">{n.icon}</span>
                <h3 className="mt-3 font-bold text-foreground">{tx(n.cardTitle, NICHE_CARD_EN[n.slug]?.t ?? n.cardTitle)}</h3>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">{tx(n.cardBody, NICHE_CARD_EN[n.slug]?.b ?? n.cardBody)}</p>
                <span className="mt-4 text-sm font-semibold text-primary underline underline-offset-4">
                  {tx(n.cardCta, NICHE_CARD_EN[n.slug]?.c ?? n.cardCta)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* RECARGA DE MINUTOS + COMPARATIVO */}
      <section className="border-y border-border/60 bg-muted/35">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-widest text-primary">
              {tx("Modelo transparente e sem amarras", "Transparent pay-as-you-go model")}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold">
              {tx("Do anfitrião de 1 imóvel à grande rede hoteleira.", "From a single Airbnb host to a global hotel chain.")}
            </h2>
            <p className="mt-3 text-muted-foreground">
              {tx("Comece hoje sem taxa de adesão, sem mensalidade e sem comprar hardware dedicado. Pagamento via Pix no Brasil e cartão internacional em qualquer país.", "Start today with no setup fee, no monthly subscription and no dedicated hardware. Pay via Pix in Brazil or international cards worldwide.")}
            </p>
            <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card p-4 shadow-sm">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3 font-semibold">{tx("Comparação", "Comparison")}</th>
                    <th className="py-2 pr-3 font-semibold text-primary">TouristTalk</th>
                    <th className="py-2 font-semibold">{tx("Aparelho dedicado", "Dedicated device")}</th>
                  </tr>
                </thead>
                <tbody>
                  {DEVICE_COMPARISON.slice(0, 6).map((row) => (
                    <tr key={tx(row.feature, COMPARISON_EN[row.feature] ?? row.feature)} className="border-b border-border/50 last:border-0">
                      <td className="py-2 pr-3 font-medium">{tx(row.feature, COMPARISON_EN[row.feature] ?? row.feature)}</td>
                      <td className="py-2 pr-3 font-medium text-foreground">{tx(row.touristtalk, COMPARISON_EN[row.touristtalk] ?? row.touristtalk)}</td>
                      <td className="py-2 text-muted-foreground">{tx(row.device, COMPARISON_EN[row.device] ?? row.device)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <article className="card-soft border-2 border-primary p-8">
            <span className="w-fit rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase text-primary-foreground">
              {tx("Recarga de minutos pré-pagos", "Prepaid minute top-up")}
            </span>
            <h3 className="mt-4 font-display text-2xl font-extrabold">
              {pack ? pack.name : tx("Compre minutos quando precisar", "Buy minutes whenever you need")}
            </h3>
            <p className="mt-2 text-4xl font-extrabold">
              {pack ? (
                <>
                  {money(pack.amountCents, pack.currency, locale)}
                  <span className="text-base font-medium text-muted-foreground">
                    {` / ${pack.monthlyMinutes ?? 0} min`}
                  </span>
                </>
              ) : (
                <span className="text-base font-medium text-muted-foreground">
                  {tx("Consulte os valores por país", "See prices by country")}
                </span>
              )}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              {tx("Pagamento único. Sem renovação automática. Seus minutos ficam disponíveis para toda a equipe usar quando precisar — e o visitante nunca paga.", "One-time payment. No auto-renewal. Your minutes stay available for your whole team — and guests never pay.")}
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                to="/pricing"
                className="btn-base btn-secondary w-full text-sm"
                onClick={() => track("pricing_view", { surface: "home_cta" })}
              >
                {tx("Ver todos os pacotes", "See all packages")}
              </Link>
              <Link
                to="/auth"
                className="btn-base btn-primary w-full text-sm"
                onClick={() => track("qr_creation_start", { from: "home_pack" })}
              >
                {tx("Criar conta grátis", "Create free account")}
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* CTA FINAL GLOBAL */}
      <section className="hero-dark-gradient text-white">
        <div className="mx-auto max-w-4xl px-5 py-16 text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl">
            {tx("Pronto para atender turistas em qualquer idioma com mais proteção?", "Ready to serve travelers in any language with added protection?")}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-300">
            {tx("Cadastro grátis, sem cartão. O QR Code do seu comércio é liberado ao ativar um pacote de minutos (consulte a tabela oficial em Planos).", "Free sign-up, no card required. Your business QR Code is unlocked upon activating a minute pack (see official pricing in Plans).")}
          </p>
          <div className="mx-auto mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/auth"
              className="btn-base btn-primary px-8"
              onClick={() => track("merchant_signup", { from: "home_final" })}
            >
              {tx("Criar conta grátis", "Create free account")}
            </Link>
            <a
              href="https://idguardian.pagcar.com.br/hotelaria"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-base border border-white/25 bg-white/10 px-7 text-white hover:bg-white/15"
            >
              🛡️ {tx("Integrar com ID Guardian", "Integrate with ID Guardian")}
            </a>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
