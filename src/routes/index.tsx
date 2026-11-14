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

const title = "TouristTalk — Multiatendimento multilíngue por QR Code";
const description =
  "Seu cliente escaneia, sua equipe atende e cada um fala o próprio idioma. Atendimento multilíngue por QR Code para hotéis, restaurantes, quiosques, lojas, transporte e eventos.";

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
      { property: "og:image:alt", content: "TouristTalk — tradução em tempo real por QR Code para turismo no mundo todo" },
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
  { n: 1, t: "O cliente escaneia o QR Code", d: "Sem baixar aplicativo e sem cadastro.", te: "The customer scans the QR Code", de: "No app download and no sign-up." },
  { n: 2, t: "Escolhe o idioma dele", d: "O celular sugere o idioma automaticamente.", te: "Picks their language", de: "The phone suggests the language automatically." },
  { n: 3, t: "Sua equipe recebe o atendimento", d: "O chamado vai para quem está disponível.", te: "Your team takes the call", de: "The call goes to whoever is available." },
  { n: 4, t: "A conversa acontece em tempo real", d: "Cada pessoa fala e ouve no próprio idioma.", te: "The conversation happens in real time", de: "Each person speaks and hears their own language." },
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
  airbnb: { t: "Airbnb & vacation rentals", b: "Guests at the rental, hosts answering remotely on their own phone.", c: "See for rentals" },
  hoteis: { t: "Hotels & guesthouses", b: "Reception, concierge, restaurant and rooms serving guests in any language.", c: "See for hotels" },
  restaurantes: { t: "Restaurants", b: "Welcome, take orders, answer menu questions and handle payment in the guest's language.", c: "See for restaurants" },
  quiosques: { t: "Kiosks & beach vendors", b: "Serve international tourists on the beach or at the stand with just a QR Code.", c: "See for kiosks" },
  receptivos: { t: "Tours & local operators", b: "Guides and tour operators talking to groups from any country.", c: "See for tours" },
  transporte: { t: "Transport & drivers", b: "Drivers and transfers understanding passengers from anywhere.", c: "See for transport" },
  lojas: { t: "Shops & retail", b: "Sell to foreign customers explaining products, sizes and prices.", c: "See for shops" },
  eventos: { t: "Events", b: "Booths, fairs and events serving international visitors.", c: "See for events" },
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
      {/* HERO */}
      <section className="surface-gradient border-b border-border/60">
        <div className="mx-auto max-w-5xl px-5 py-16 text-center sm:py-20">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
            {tx("🎉 Cadastro 100% grátis · Sem cartão · Sem mensalidade", "🎉 100% free sign-up · No card · No monthly fee")}
          </p>
          <p className="font-display text-sm font-bold uppercase tracking-widest text-primary">
            {tx("Sistema de multiatendimento multilíngue via QR Code", "Multilingual multi-service system via QR Code")}
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">
            {tx("Atenda vários turistas ao mesmo tempo, no idioma deles — mesmo à distância.", "Serve many tourists at once, in their language — even from far away.")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            {tx("Você e sua equipe usam o celular que já têm; o turista usa o dele. Ele escaneia o QR Code e vocês conversam por voz em tempo real, em 27 idiomas — você no balcão, em casa ou na rua, ele no quarto, na mesa ou no imóvel alugado.", "You and your team use the phones you already have; the tourist uses theirs. They scan the QR Code and you talk by voice in real time, in 27 languages — you at the counter, at home or on the move, they in the room, at the table or in the rental.")}
          </p>
          <div className="mx-auto mt-6 grid max-w-4xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-4">
            {([
              { to: "/airbnb", i: "🏡", t: tx("Airbnb e temporada", "Airbnb & rentals"), d: tx("O hóspede tira dúvidas no imóvel; o anfitrião responde de casa, em tempo real.", "The guest asks questions at the rental; the host answers from home, in real time.") },
              { to: "/hoteis", i: "🏨", t: tx("Hotel com vários quartos", "Hotels, many rooms"), d: tx("Um QR em cada quarto: vários hóspedes chamam a recepção ao mesmo tempo.", "A QR in every room: many guests can call reception at the same time.") },
              { to: "/restaurantes", i: "🍽️", t: tx("Restaurantes e quiosques", "Restaurants & kiosks"), d: tx("QR na mesa: o turista fala no celular dele, sem pegar o seu.", "QR on the table: the tourist speaks on their phone, never yours.") },
              { to: "/how-it-works", hash: "atendimento-remoto", i: "📍", t: tx("Equipe longe do balcão", "Team away from the desk"), d: tx("Você e seus funcionários atendem de onde estiverem.", "You and your staff answer from wherever you are.") },
            ] as const).map((c) => (
              <Link to={c.to} {...("hash" in c ? { hash: c.hash } : {})} key={c.t} className="card-soft p-4 transition-colors hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                <p aria-hidden="true" className="text-2xl">{c.i}</p>
                <p className="mt-1 font-bold text-foreground">{c.t}</p>
                <p className="mt-1 text-sm text-muted-foreground">{c.d}</p>
                <span className="mt-3 inline-block text-sm font-medium text-primary">{tx("Ver atendimento →", "Explore guest service →")}</span>
              </Link>
            ))}
          </div>
          <ul className="mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-2 text-sm font-medium">
            {[
              tx("Cada um no seu celular", "Everyone on their own phone"),
              tx("Atendimento local ou à distância", "On-site or remote service"),
              tx("Sem baixar aplicativo", "No app to download"),
              tx("Grátis para o turista", "Free for the tourist"),
            ].map((s) => (
              <li key={s} className="rounded-full border border-border bg-background/70 px-3 py-1 text-foreground">
                ✓ {s}
              </li>
            ))}
          </ul>
          <div className="mx-auto mt-8 grid max-w-lg gap-3 sm:grid-cols-3">
            <Link
              to="/auth"
              className="btn-base btn-primary w-full"
              onClick={() => track("hero_cta_click", { cta: "create_qr" })}
            >
              {tx("Criar meu QR Code", "Create my QR Code")}
            </Link>
            <Link
              to="/demo"
              className="btn-base btn-secondary w-full"
              onClick={() => {
                track("hero_cta_click", { cta: "demo" });
                track("demo_click", { surface: "hero" });
              }}
            >
              {tx("Experimentar agora", "Try it now")}
            </Link>
            <Link
              to="/solucoes"
              className="btn-base btn-secondary w-full"
              onClick={() => track("hero_cta_click", { cta: "segments" })}
            >
              {tx("Ver segmentos", "See industries")}
            </Link>
          </div>
          <p className="mx-auto mt-5 max-w-xl text-sm font-medium text-foreground">
            {tx("Crie sua conta grátis em 30 segundos e conheça o painel por dentro: gere seu QR Code e explore todos os recursos antes de comprar qualquer minuto.", "Create your free account in 30 seconds and explore the dashboard: generate your QR Code and try every feature before buying any minutes.")}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {tx("O estabelecimento contrata. O visitante nunca paga e não instala nada.", "The business buys prepaid minutes. The visitor never pays and installs nothing.")}
          </p>
        </div>
      </section>

      <TouristFreeDemo surface="home" />

      <section className="border-b border-border/60">
        <figure className="mx-auto max-w-5xl px-5 py-10">
          <img
            src="/touristtalk-real-time-travel-translator-worldwide.jpg"
            alt="TouristTalk: tradução em tempo real por QR Code em viagens, hotéis, transporte, passeios, restaurantes, compras e eventos"
            title="TouristTalk — Real-time travel translator worldwide"
            width={1536}
            height={1024}
            loading="eager"
            className="h-auto w-full rounded-2xl border border-border/60 shadow-sm"
          />
          <figcaption className="mt-3 text-center text-sm text-muted-foreground">
            {tx("Conectando pessoas sem barreiras: voz, texto e foto em vários idiomas, em tempo real.", "Connecting people without barriers: voice, text and photos in many languages, in real time.")}
          </figcaption>
        </figure>
      </section>

      {/* VIAJANTE + COMÉRCIO */}
      <section className="mx-auto max-w-5xl px-5 py-14">
        <div className="grid gap-5 md:grid-cols-2">
          <article className="card-soft border-2 border-primary p-6">
            <p aria-hidden="true" className="text-3xl">🎒</p>
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-primary">{tx("Para o viajante", "For travelers")}</p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">{tx("Sua voz em 27 idiomas, do táxi à farmácia", "Your voice in 27 languages, from taxis to pharmacies")}</h2>
            <ul className="mt-4 grid gap-3 text-sm text-muted-foreground">
              <li><strong className="text-foreground">{tx("Seu próprio QR Code no bolso:", "Your own QR Code in your pocket:")}</strong> {tx("mostre na tela do celular para o motorista, garçom, guia ou médico escanear e falar com você no idioma dele.", "show it on your phone so a driver, waiter, guide or doctor scans it and talks to you in their language.")}</li>
              <li><strong className="text-foreground">{tx("Ao vivo ou sem internet, você escolhe:", "Live or offline, your choice:")}</strong> {tx("use o Intérprete de Bolso em tempo real ou suas diárias offline guardadas quando o sinal falhar.", "use the Pocket Interpreter in real time or your saved offline days when the signal drops.")}</li>
              <li><strong className="text-foreground">{tx("Prefira quem fala com você:", "Choose places that speak your language:")}</strong> {tx("encontre na Vitrine hotéis, restaurantes e passeios que já usam TouristTalk no seu destino.", "find hotels, restaurants and tours already using TouristTalk at your destination in the Directory.")}</li>
            </ul>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Link to="/auth" className="btn-base btn-primary w-full" onClick={() => track("hero_cta_click", { cta: "traveler_qr" })}>
                {tx("Criar meu QR Code grátis", "Create my free QR Code")}
              </Link>
              <Link to="/vitrine" className="btn-base btn-secondary w-full" onClick={() => track("hero_cta_click", { cta: "traveler_directory" })}>
                {tx("Ver a Vitrine", "See the Directory")}
              </Link>
            </div>
          </article>
          <article className="card-soft p-6">
            <p aria-hidden="true" className="text-3xl">🏪</p>
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-primary">{tx("Para comércios", "For businesses")}</p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">{tx("Atenda o mundo sem contratar intérpretes", "Serve the world without hiring interpreters")}</h2>
            <ul className="mt-4 grid gap-3 text-sm text-muted-foreground">
              <li><strong className="text-foreground">{tx("QR Code no balcão, mesa ou quarto:", "QR Code at the desk, table or room:")}</strong> {tx("o visitante aponta a câmera e fala com sua equipe no idioma dele.", "the visitor points the camera and talks to your team in their language.")}</li>
              <li><strong className="text-foreground">{tx("Sem aparelho dedicado:", "No dedicated device:")}</strong> {tx("cada pessoa usa o próprio celular, com fila organizada.", "everyone uses their own phone, with an organized queue.")}</li>
              <li><strong className="text-foreground">{tx("Na Vitrine mundial:", "In the global Directory:")}</strong> {tx("viajantes encontram e preferem seu comércio.", "travelers find and choose your business.")}</li>
            </ul>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Link to="/solucoes" className="btn-base btn-secondary w-full">{tx("Ver segmentos", "See industries")}</Link>
              <Link to="/demo" className="btn-base btn-secondary w-full">{tx("Testar demonstração", "Try the demo")}</Link>
            </div>
          </article>
        </div>
      </section>

      {/* SEM APP, SEM EQUIPAMENTO, SEM CADASTRO */}
      <section className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          {tx("Sem aplicativo. Sem equipamento. Sem cadastro.", "No app. No equipment. No sign-up.")}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
          {tx("Nada para comprar e nada para instalar. Cada pessoa usa o próprio celular: o turista escaneia o QR Code e escolhe o idioma dele, sua equipe atende no idioma nativo — e os dois conversam ao mesmo tempo, sem passar o telefone de mão em mão.", "Nothing to buy and nothing to install. Everyone uses their own phone: the tourist scans the QR Code and picks their language, your staff answers in their native language — and both talk at the same time, without passing the phone back and forth.")}
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <li className="card-soft p-5">
            <p aria-hidden="true" className="text-2xl">🚫📲</p>
            <h3 className="mt-3 font-bold">{tx("Nenhum app para o visitante", "No app for the visitor")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {tx("Abre direto no navegador do celular ao escanear o QR Code.", "Opens straight in the phone browser when the QR Code is scanned.")}
            </p>
          </li>
          <li className="card-soft p-5">
            <p aria-hidden="true" className="text-2xl">🚫🎧</p>
            <h3 className="mt-3 font-bold">{tx("Nenhum equipamento", "No equipment")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {tx("Sem tradutor de bolso, fone ou tablet dedicado. Só o celular que já está no bolso.", "No pocket translator, headset or dedicated tablet. Just the phone already in your pocket.")}
            </p>
          </li>
          <li className="card-soft p-5">
            <p aria-hidden="true" className="text-2xl">🚫📝</p>
            <h3 className="mt-3 font-bold">{tx("Nenhum cadastro", "No sign-up")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {tx("Sem login, sem e-mail e sem cartão para o turista. Zero atrito no primeiro contato.", "No login, no email and no card for the tourist. Zero friction at first contact.")}
            </p>
          </li>
          <li className="card-soft p-5">
            <p aria-hidden="true" className="text-2xl">📱↔️💻</p>
            <h3 className="mt-3 font-bold">{tx("Cada um no seu aparelho", "Everyone on their own device")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {tx("A conversa acontece simultaneamente, cada pessoa falando e ouvindo no próprio idioma.", "The conversation happens simultaneously, each person speaking and hearing their own language.")}
            </p>
          </li>
        </ul>
        <div className="mx-auto mt-8 grid max-w-md gap-3 sm:grid-cols-2">
          <Link
            to="/demo"
            className="btn-base btn-secondary w-full"
            onClick={() => track("demo_click", { surface: "no_app_block" })}
          >
            {tx("Ver funcionando", "See it in action")}
          </Link>
          <InstallButton
            surface="home_no_app_block"
            label={tx("Instalar o app do comerciante", "Install the merchant app")}
            className="btn-base btn-primary w-full"
          />
        </div>
      </section>

      {/* DOIS DISPOSITIVOS */}
      <section className="mx-auto max-w-5xl border-t border-border/60 px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          {tx("Dois dispositivos. Uma conversa.", "Two devices. One conversation.")}
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="card-soft p-6">
            <p aria-hidden="true" className="text-3xl">📱</p>
            <h3 className="mt-3 font-bold">{tx("Visitante", "Visitor")}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {tx("Escaneia o QR Code, confirma o idioma e fala pelo navegador. Sem app, sem cadastro, sem cartão.", "Scans the QR Code, confirms the language and speaks through the browser. No app, no sign-up, no card.")}
            </p>
          </article>
          <article className="card-soft p-6">
            <p aria-hidden="true" className="text-3xl">💻</p>
            <h3 className="mt-3 font-bold">{tx("Sua equipe", "Your team")}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {tx("Fica disponível na central de atendimento, aceita o chamado e conversa em português enquanto o visitante ouve no idioma dele.", "Stays available in the service desk, accepts the call and speaks in their own language while the visitor hears theirs.")}
            </p>
          </article>
        </div>
      </section>

      {/* CATEGORIA: APP DE BOLSO x INFRAESTRUTURA DE ATENDIMENTO */}
      <CategoryPositioning />

      {/* COMO FUNCIONA */}
      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">{tx("Como funciona", "How it works")}</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <li key={s.n} className="card-soft p-5">
                <span className="brand-gradient inline-flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                  {s.n}
                </span>
                <h3 className="mt-3 font-bold">{tx(s.t, s.te)}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{tx(s.d, s.de)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 text-center">
            <Link to="/how-it-works" className="text-sm font-medium underline">
              {tx("Ver o funcionamento em detalhe", "See how it works in detail")}
            </Link>
          </div>
        </div>
      </section>

      {/* SEGMENTOS */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          {tx("Feito para quem atende o mundo", "Built for those who serve the world")}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
          {tx("Cada segmento tem sua própria operação — escolha o seu e veja como funciona na prática.", "Each industry works differently — pick yours and see how it works in practice.")}
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NICHES.map((n) => (
            <li key={n.slug}>
              <Link
                to={n.route}
                onClick={() => track("segment_click", { segment: n.slug, from: "home" })}
                className="card-soft flex h-full flex-col p-6 transition-colors hover:border-primary"
              >
                <span aria-hidden="true" className="text-3xl">{n.icon}</span>
                <h3 className="mt-3 font-bold">{tx(n.cardTitle, NICHE_CARD_EN[n.slug]?.t ?? n.cardTitle)}</h3>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">{tx(n.cardBody, NICHE_CARD_EN[n.slug]?.b ?? n.cardBody)}</p>
                <span className="mt-4 text-sm font-medium underline">{tx(n.cardCta, NICHE_CARD_EN[n.slug]?.c ?? n.cardCta)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* PEQUENOS NEGÓCIOS + RECARGA DE MINUTOS */}
      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-14 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              {tx("Não precisa ser uma grande empresa.", "You don't need to be a big company.")}
            </h2>
            <p className="mt-3 text-muted-foreground">
              {tx("Um quiosque, uma van, uma loja de rua ou um guia autônomo podem começar hoje. Você compra minutos e usa quando precisar.", "A kiosk, a van, a street shop or a freelance guide can start today. Buy minutes and use them whenever you need.")}
            </p>
            <ul className="mt-4 grid gap-2 text-sm text-muted-foreground">
              <li>{tx("• Sem mensalidade", "• No monthly fee")}</li>
              <li>{tx("• Sem comprar equipamento", "• No equipment to buy")}</li>
              <li>{tx("• O visitante nunca paga", "• The visitor never pays")}</li>
            </ul>
          </div>
          <article className="card-soft border-2 border-primary p-6">
            <span className="w-fit rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase text-primary-foreground">
              {tx("Recarga de minutos", "Minute top-up")}
            </span>
            <h3 className="mt-3 font-display text-2xl font-extrabold">
              {pack ? pack.name : "Compre minutos quando precisar"}
            </h3>
            <p className="mt-2 text-3xl font-extrabold">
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
            <p className="mt-2 text-sm text-muted-foreground">
              {tx("Pagamento único. Sem mensalidade. Seus minutos ficam disponíveis para usar quando precisar.", "One-time payment. No monthly fee. Your minutes stay available whenever you need them.")}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Link
                to="/pricing"
                className="btn-base btn-secondary w-full"
                onClick={() => track("pricing_view", { surface: "home_cta" })}
              >
                {tx("Ver pacotes", "See packages")}
              </Link>
              <Link
                to="/auth"
                className="btn-base btn-primary w-full"
                onClick={() => track("qr_creation_start", { from: "home_pack" })}
              >
                {tx("Começar agora", "Start now")}
              </Link>
            </div>
          </article>
        </div>
      </section>


      {/* EQUIPE E ROTEAMENTO */}
      <section className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          {tx("O chamado chega para quem está disponível", "The call reaches whoever is available")}
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <article className="card-soft p-5">
            <h3 className="font-bold">{tx("Vários pontos de atendimento", "Multiple service points")}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {tx("Recepção, restaurante, quartos, estandes ou mesas — cada ponto com seu QR Code.", "Reception, restaurant, rooms, booths or tables — each point with its own QR Code.")}
            </p>
          </article>
          <article className="card-soft p-5">
            <h3 className="font-bold">{tx("Equipe com disponibilidade", "Team availability")}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {tx("Seus atendentes ficam online, recebem o chamado e aceitam quando podem atender.", "Your staff go online, receive the call and accept when they can help.")}
            </p>
          </article>
          <article className="card-soft p-5">
            <h3 className="font-bold">{tx("Fila organizada", "Organized queue")}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {tx("Se todos estiverem ocupados, o visitante vê a posição na fila em vez de ser ignorado.", "If everyone is busy, the visitor sees their place in line instead of being ignored.")}
            </p>
          </article>
        </div>
      </section>

      {/* COMPARATIVO */}
      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-4xl px-5 py-14">
          <h2 className="text-2xl font-bold sm:text-3xl">{tx("Por que sem equipamento dedicado?", "Why no dedicated device?")}</h2>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-3 pr-4 font-semibold">{tx("Comparação", "Comparison")}</th>
                  <th className="py-3 pr-4 font-semibold">TouristTalk</th>
                  <th className="py-3 font-semibold">{tx("Equipamento dedicado", "Dedicated device")}</th>
                </tr>
              </thead>
              <tbody>
                {DEVICE_COMPARISON.map((row) => (
                  <tr key={tx(row.feature, COMPARISON_EN[row.feature] ?? row.feature)} className="border-b border-border/60 align-top">
                    <td className="py-3 pr-4 font-medium">{tx(row.feature, COMPARISON_EN[row.feature] ?? row.feature)}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{tx(row.touristtalk, COMPARISON_EN[row.touristtalk] ?? row.touristtalk)}</td>
                    <td className="py-3 text-muted-foreground">{tx(row.device, COMPARISON_EN[row.device] ?? row.device)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* VIAJANTE */}
      <section className="mx-auto max-w-4xl px-5 py-14 text-center">
        <h2 className="text-2xl font-bold sm:text-3xl">{tx("Está viajando?", "Traveling?")}</h2>
        <p className="mt-3 text-muted-foreground">
          {tx("Procure o QR Code do TouristTalk no estabelecimento, escaneie e fale no seu idioma. É gratuito para você.", "Look for the TouristTalk QR Code at the venue, scan it and speak your language. It's free for you.")}
        </p>
        <div className="mx-auto mt-6 grid max-w-md gap-3 sm:grid-cols-2">
          <Link
            to="/for-travelers"
            className="btn-base btn-secondary w-full"
            onClick={() => track("segment_click", { to: "travelers", from: "home" })}
          >
            {tx("Sou viajante", "I'm a traveler")}
          </Link>
          <Link
            to="/demo"
            className="btn-base btn-primary w-full"
            onClick={() => {
              track("demo_click", { surface: "traveler_block" });
              track("visitor_demo_start", { surface: "home" });
            }}
          >
            {tx("Experimentar agora", "Try it now")}
          </Link>
        </div>
      </section>

      {/* GLOBAL */}
      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-4xl px-5 py-14 text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">{tx("Pensado para o mundo todo", "Designed for the whole world")}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            {tx("Cobrança em Pix no Brasil e cartão internacional fora dele, idiomas configuráveis e arquitetura pronta para novos países.", "Pix payments in Brazil and international cards elsewhere, configurable languages and an architecture ready for new countries.")}
          </p>
          <div className="mx-auto mt-8 grid max-w-md gap-3 sm:grid-cols-2">
            <Link
              to="/for-business"
              className="btn-base btn-secondary w-full"
            >
              {tx("Para o seu negócio", "For your business")}
            </Link>
            <Link
              to="/auth"
              className="btn-base btn-primary w-full"
              onClick={() => track("merchant_signup", { from: "home_final" })}
            >
              {tx("Criar meu TouristTalk", "Create my TouristTalk")}
            </Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
