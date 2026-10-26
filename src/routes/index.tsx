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
import { SITE_ORIGIN } from "@/lib/content/registry";
import { siteEntityGraph } from "@/lib/seo/entity";

const title = "TouristTalk — Um QR Code. Qualquer idioma. Atendimento em tempo real.";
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
    links: [{ rel: "canonical", href: `${SITE_ORIGIN}/` }],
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
  { n: 1, t: "O cliente escaneia o QR Code", d: "Sem baixar aplicativo e sem cadastro." },
  { n: 2, t: "Escolhe o idioma dele", d: "O celular sugere o idioma automaticamente." },
  { n: 3, t: "Sua equipe recebe o atendimento", d: "O chamado vai para quem está disponível." },
  { n: 4, t: "A conversa acontece em tempo real", d: "Cada pessoa fala e ouve no próprio idioma." },
];

function money(cents: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

function Index() {
  const { locale } = useI18n();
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
            🎉 Cadastro 100% grátis · Sem cartão · Sem mensalidade
          </p>
          <p className="font-display text-sm font-bold uppercase tracking-widest text-primary">
            Um QR Code. Qualquer idioma. Atendimento em tempo real.
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">
            Fale com qualquer pessoa. Em qualquer idioma.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Seu cliente escaneia. Seu funcionário atende. Cada um fala seu idioma.
          </p>
          <div className="mx-auto mt-8 grid max-w-lg gap-3 sm:grid-cols-3">
            <Link
              to="/auth"
              className="btn-base btn-primary w-full"
              onClick={() => track("hero_cta_click", { cta: "create_qr" })}
            >
              Criar meu QR Code
            </Link>
            <Link
              to="/demo"
              className="btn-base btn-secondary w-full"
              onClick={() => {
                track("hero_cta_click", { cta: "demo" });
                track("demo_click", { surface: "hero" });
              }}
            >
              Experimentar agora
            </Link>
            <Link
              to="/solucoes"
              className="btn-base btn-secondary w-full"
              onClick={() => track("hero_cta_click", { cta: "segments" })}
            >
              Ver segmentos
            </Link>
          </div>
          <p className="mx-auto mt-5 max-w-xl text-sm font-medium text-foreground">
            Crie sua conta grátis em 30 segundos e conheça o painel por dentro: gere seu QR Code e
            explore todos os recursos antes de comprar qualquer minuto.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            O estabelecimento contrata. O visitante nunca paga e não instala nada.
          </p>
        </div>
      </section>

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
            Conectando pessoas sem barreiras: voz, texto e foto em vários idiomas, em tempo real.
          </figcaption>
        </figure>
      </section>

      {/* SEM APP, SEM EQUIPAMENTO, SEM CADASTRO */}
      <section className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          Sem aplicativo. Sem equipamento. Sem cadastro.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
          Nada para comprar e nada para instalar. Cada pessoa usa o próprio celular: o turista
          escaneia o QR Code e escolhe o idioma dele, sua equipe atende no idioma nativo — e os dois
          conversam ao mesmo tempo, sem passar o telefone de mão em mão.
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <li className="card-soft p-5">
            <p aria-hidden="true" className="text-2xl">🚫📲</p>
            <h3 className="mt-3 font-bold">Nenhum app para o visitante</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Abre direto no navegador do celular ao escanear o QR Code.
            </p>
          </li>
          <li className="card-soft p-5">
            <p aria-hidden="true" className="text-2xl">🚫🎧</p>
            <h3 className="mt-3 font-bold">Nenhum equipamento</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Sem tradutor de bolso, fone ou tablet dedicado. Só o celular que já está no bolso.
            </p>
          </li>
          <li className="card-soft p-5">
            <p aria-hidden="true" className="text-2xl">🚫📝</p>
            <h3 className="mt-3 font-bold">Nenhum cadastro</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Sem login, sem e-mail e sem cartão para o turista. Zero atrito no primeiro contato.
            </p>
          </li>
          <li className="card-soft p-5">
            <p aria-hidden="true" className="text-2xl">📱↔️💻</p>
            <h3 className="mt-3 font-bold">Cada um no seu aparelho</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              A conversa acontece simultaneamente, cada pessoa falando e ouvindo no próprio idioma.
            </p>
          </li>
        </ul>
        <div className="mx-auto mt-8 grid max-w-md gap-3 sm:grid-cols-2">
          <Link
            to="/demo"
            className="btn-base btn-secondary w-full"
            onClick={() => track("demo_click", { surface: "no_app_block" })}
          >
            Ver funcionando
          </Link>
          <InstallButton
            surface="home_no_app_block"
            label="Instalar o app do comerciante"
            className="btn-base btn-primary w-full"
          />
        </div>
      </section>

      {/* DOIS DISPOSITIVOS */}
      <section className="mx-auto max-w-5xl border-t border-border/60 px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          Dois dispositivos. Uma conversa.
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="card-soft p-6">
            <p aria-hidden="true" className="text-3xl">📱</p>
            <h3 className="mt-3 font-bold">Visitante</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Escaneia o QR Code, confirma o idioma e fala pelo navegador. Sem app, sem cadastro,
              sem cartão.
            </p>
          </article>
          <article className="card-soft p-6">
            <p aria-hidden="true" className="text-3xl">💻</p>
            <h3 className="mt-3 font-bold">Sua equipe</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Fica disponível na central de atendimento, aceita o chamado e conversa em português
              enquanto o visitante ouve no idioma dele.
            </p>
          </article>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">Como funciona</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <li key={s.n} className="card-soft p-5">
                <span className="brand-gradient inline-flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                  {s.n}
                </span>
                <h3 className="mt-3 font-bold">{s.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 text-center">
            <Link to="/how-it-works" className="text-sm font-medium underline">
              Ver o funcionamento em detalhe
            </Link>
          </div>
        </div>
      </section>

      {/* SEGMENTOS */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          Feito para quem atende o mundo
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
          Cada segmento tem sua própria operação — escolha o seu e veja como funciona na prática.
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
                <h3 className="mt-3 font-bold">{n.cardTitle}</h3>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">{n.cardBody}</p>
                <span className="mt-4 text-sm font-medium underline">{n.cardCta}</span>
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
              Não precisa ser uma grande empresa.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Um quiosque, uma van, uma loja de rua ou um guia autônomo podem começar hoje. Você
              compra minutos e usa quando precisar.
            </p>
            <ul className="mt-4 grid gap-2 text-sm text-muted-foreground">
              <li>• Sem mensalidade</li>
              <li>• Sem comprar equipamento</li>
              <li>• O visitante nunca paga</li>
            </ul>
          </div>
          <article className="card-soft border-2 border-primary p-6">
            <span className="w-fit rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase text-primary-foreground">
              Recarga de minutos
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
                  Consulte os valores por país
                </span>
              )}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Pagamento único. Sem mensalidade. Seus minutos ficam disponíveis para usar quando
              precisar.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Link
                to="/pricing"
                className="btn-base btn-secondary w-full"
                onClick={() => track("pricing_view", { surface: "home_cta" })}
              >
                Ver pacotes
              </Link>
              <Link
                to="/auth"
                className="btn-base btn-primary w-full"
                onClick={() => track("qr_creation_start", { from: "home_pack" })}
              >
                Começar agora
              </Link>
            </div>
          </article>
        </div>
      </section>


      {/* EQUIPE E ROTEAMENTO */}
      <section className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          O chamado chega para quem está disponível
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <article className="card-soft p-5">
            <h3 className="font-bold">Vários pontos de atendimento</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Recepção, restaurante, quartos, estandes ou mesas — cada ponto com seu QR Code.
            </p>
          </article>
          <article className="card-soft p-5">
            <h3 className="font-bold">Equipe com disponibilidade</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Seus atendentes ficam online, recebem o chamado e aceitam quando podem atender.
            </p>
          </article>
          <article className="card-soft p-5">
            <h3 className="font-bold">Fila organizada</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Se todos estiverem ocupados, o visitante vê a posição na fila em vez de ser ignorado.
            </p>
          </article>
        </div>
      </section>

      {/* COMPARATIVO */}
      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-4xl px-5 py-14">
          <h2 className="text-2xl font-bold sm:text-3xl">Por que sem equipamento dedicado?</h2>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-3 pr-4 font-semibold">Comparação</th>
                  <th className="py-3 pr-4 font-semibold">TouristTalk</th>
                  <th className="py-3 font-semibold">Equipamento dedicado</th>
                </tr>
              </thead>
              <tbody>
                {DEVICE_COMPARISON.map((row) => (
                  <tr key={row.feature} className="border-b border-border/60 align-top">
                    <td className="py-3 pr-4 font-medium">{row.feature}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{row.touristtalk}</td>
                    <td className="py-3 text-muted-foreground">{row.device}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* VIAJANTE */}
      <section className="mx-auto max-w-4xl px-5 py-14 text-center">
        <h2 className="text-2xl font-bold sm:text-3xl">Está viajando?</h2>
        <p className="mt-3 text-muted-foreground">
          Procure o QR Code do TouristTalk no estabelecimento, escaneie e fale no seu idioma. É
          gratuito para você.
        </p>
        <div className="mx-auto mt-6 grid max-w-md gap-3 sm:grid-cols-2">
          <Link
            to="/for-travelers"
            className="btn-base btn-secondary w-full"
            onClick={() => track("segment_click", { to: "travelers", from: "home" })}
          >
            Sou viajante
          </Link>
          <Link
            to="/demo"
            className="btn-base btn-primary w-full"
            onClick={() => {
              track("demo_click", { surface: "traveler_block" });
              track("visitor_demo_start", { surface: "home" });
            }}
          >
            Experimentar agora
          </Link>
        </div>
      </section>

      {/* GLOBAL */}
      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-4xl px-5 py-14 text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">Pensado para o mundo todo</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Cobrança em Pix no Brasil e cartão internacional fora dele, idiomas configuráveis e
            arquitetura pronta para novos países.
          </p>
          <div className="mx-auto mt-8 grid max-w-md gap-3 sm:grid-cols-2">
            <Link
              to="/for-business"
              className="btn-base btn-secondary w-full"
            >
              Para o seu negócio
            </Link>
            <Link
              to="/auth"
              className="btn-base btn-primary w-full"
              onClick={() => track("merchant_signup", { from: "home_final" })}
            >
              Criar meu TouristTalk
            </Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
