import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "Como funciona — TouristTalk" },
      {
        name: "description",
        content:
          "Crie um QR Code, coloque no seu balcão e atenda turistas em qualquer idioma com tradução de voz em tempo real.",
      },
      { property: "og:title", content: "Como funciona — TouristTalk" },
      {
        property: "og:description",
        content: "Do QR Code à conversa traduzida em tempo real, em seis passos simples.",
      },
      { property: "og:url", content: "https://touristtalk.com.br/how-it-works" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/how-it-works" }],
  }),
  component: HowItWorks,
});

function HowItWorks() {
  const { t, tx } = useI18n();
  const steps = [1, 2, 3, 4, 5, 6];

  return (
    <SitePage>
      <PageIntro title={t("how.title")} subtitle={t("pitch.body")} />
      <section id="atendimento-remoto" className="scroll-mt-24 border-b border-border/60">
        <div className="mx-auto max-w-4xl px-5 py-12">
          <h2 className="text-2xl font-bold">{tx("Sua equipe atende à distância, cada pessoa no próprio celular", "Your team serves remotely, each person on their own phone")}</h2>
          <p className="mt-4 text-muted-foreground">{tx("O hóspede no imóvel ou no quarto escaneia o QR Code do ponto de atendimento e escolhe seu idioma. O anfitrião ou funcionário pode estar em casa ou em outro setor: com internet e a Central de Atendimento aberta, fica disponível, recebe e aceita o chamado. A conversa é por voz traduzida em tempo real.", "Guests at a rental or in a hotel room scan the service point's QR code and choose their language. The host or staff member can be at home or in another department: with internet and the service desk open, they go available, receive and accept the request. Voice conversations are translated in real time.")}</p>
          <p className="mt-4 text-muted-foreground">{tx("Vários quartos, mesas e imóveis podem enviar solicitações. O sistema direciona os chamados à equipe disponível; quando os atendentes estão ocupados, há fila. Multiatendimento não significa que uma única pessoa fala com todos ao mesmo tempo, e sem alguém online não há resposta automática do anfitrião.", "Multiple rooms, tables and properties can submit requests. The system routes them to available staff; when staff are busy, guests enter a queue. Multi-service does not mean one person speaks with everyone simultaneously, and there is no automatic host reply when nobody is online.")}</p>
          <div className="mt-6 flex flex-wrap gap-5 text-primary underline">
            <Link to="/airbnb">{tx("Airbnb e temporada", "Airbnb & vacation rentals")}</Link>
            <Link to="/hoteis">{tx("Hotéis e pousadas", "Hotels & guesthouses")}</Link>
            <Link to="/restaurantes">{tx("Restaurantes", "Restaurants")}</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-5 py-12">
        <ol className="grid gap-4 sm:grid-cols-2">
          {steps.map((n) => (
            <li key={n} className="card-soft p-5">
              <span className="brand-gradient inline-flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                {n}
              </span>
              <h2 className="mt-3 text-lg font-bold">{t(`how.${n}.t`)}</h2>
              <p className="mt-1 text-muted-foreground">{t(`how.${n}.d`)}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <Link to="/demo" className="btn-base btn-secondary w-full">
            {t("demo.cta")}
          </Link>
          <Link to="/auth" className="btn-base btn-primary w-full">
            {t("merchant.cta")}
          </Link>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Vai viajar?{" "}
          <Link to="/modo-viagem" className="text-primary underline">
            Veja o Modo Viagem e a cobertura offline
          </Link>
        </p>
      </section>
    </SitePage>
  );
}
