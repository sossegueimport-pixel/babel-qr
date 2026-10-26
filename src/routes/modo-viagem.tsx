import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";

const URL = "https://touristtalk.com.br/modo-viagem";
const TITLE = "Modo Viagem TouristTalk — atendimento por QR Code, cobertura offline e indicação";
const DESC =
  "Como o TouristTalk funciona em viagem: atendimento ao turista por QR Code no próprio celular, sem baixar aplicativo, cobertura de emergência offline incluída nos pacotes e dias extras por indicação.";

const FAQ = [
  {
    q: "Preciso baixar algum aplicativo?",
    a: "Não. O turista aponta a câmera do próprio celular para o QR Code do estabelecimento e a conversa abre no navegador.",
  },
  {
    q: "O modo offline consome meus minutos?",
    a: "Não. A tradução offline roda no seu aparelho e não desconta minutos. Ela é uma cobertura de emergência ligada a um pacote comprado.",
  },
  {
    q: "Quantos dias de cobertura offline eu tenho?",
    a: "Pacote de 100 minutos: 7 dias. Pacotes maiores: 15 dias. Se seus minutos acabarem durante a viagem, o offline continua até o fim desse prazo, com contagem regressiva.",
  },
  {
    q: "Como ganho mais dias offline?",
    a: "Indicando amigos viajantes. Quando o amigo faz a primeira recarga, você ganha dias extras de cobertura offline, até um limite de acúmulo.",
  },
];

export const Route = createFileRoute("/modo-viagem")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebPage", "@id": URL, url: URL, name: TITLE, description: DESC, inLanguage: "pt-BR" },
            {
              "@type": "Service",
              name: "TouristTalk — atendimento multilíngue por QR Code",
              serviceType: "Tradução de voz em tempo real para atendimento ao turista",
              provider: { "@type": "Organization", name: "TouristTalk", url: "https://touristtalk.com.br" },
              areaServed: "Worldwide",
            },
            {
              "@type": "FAQPage",
              mainEntity: FAQ.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ],
        }),
      },
    ],
  }),
  component: ModoViagem,
});

function ModoViagem() {
  return (
    <SitePage>
      <PageIntro
        title="Viaje sem barreira de idioma"
        subtitle="O TouristTalk é, antes de tudo, um sistema de atendimento ao turista por QR Code: o visitante usa o próprio celular, sem baixar nada, e conversa por voz traduzida em tempo real com o atendente."
      />

      <section className="mx-auto max-w-4xl px-5 py-10">
        <h2 className="font-display text-2xl font-bold">1. O principal: atendimento por QR Code</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            ["Sem aplicativo", "O turista aponta a câmera para o QR Code e a conversa abre no navegador."],
            ["Voz em tempo real", "Cada um fala no seu idioma; a tradução sai em voz e texto. 27 idiomas no atendimento pago."],
            ["Para quem atende", "Hotéis, restaurantes, lojas, quiosques, motoristas e guias atendem estrangeiros falando português."],
          ].map(([t, d]) => (
            <div key={t} className="card-soft p-5">
              <h3 className="font-bold">{t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-10">
        <h2 className="font-display text-2xl font-bold">2. Cobertura de emergência offline</h2>
        <p className="mt-2 text-muted-foreground">
          Recomendamos sempre o modo online. Para imprevistos sem sinal, os pacotes incluem uma cobertura
          offline que roda no seu aparelho, dentro do TouristTalk, e <strong>não consome seus minutos</strong>.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="card-soft p-5">
            <p className="text-sm text-muted-foreground">Pacote de 100 minutos</p>
            <p className="font-display text-3xl font-bold text-primary">7 dias</p>
          </div>
          <div className="card-soft p-5">
            <p className="text-sm text-muted-foreground">Pacotes maiores</p>
            <p className="font-display text-3xl font-bold text-primary">15 dias</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Seus minutos acabaram no meio da viagem? O offline não desliga de repente: ele segue até o fim do
          prazo, com contagem regressiva, para você recarregar com calma quando tiver Wi-Fi.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">Recurso em implantação gradual.</p>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-10">
        <h2 className="font-display text-2xl font-bold">3. Indique e ganhe dias offline</h2>
        <p className="mt-2 text-muted-foreground">
          Compartilhe seu link com amigos viajantes. Quando o amigo faz a primeira recarga, você ganha dias
          extras de cobertura offline e ele ganha dias de boas-vindas. Há um limite de acúmulo.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">Recurso em implantação gradual.</p>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-10">
        <h2 className="font-display text-2xl font-bold">Perguntas frequentes</h2>
        <dl className="mt-4 grid gap-4">
          {FAQ.map((f) => (
            <div key={f.q} className="card-soft p-5">
              <dt className="font-bold">{f.q}</dt>
              <dd className="mt-1 text-muted-foreground">{f.a}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 grid gap-3 sm:grid-cols-3">
          <Link to="/demo" className="btn-base btn-secondary w-full">Testar grátis</Link>
          <Link to="/pricing" className="btn-base btn-secondary w-full">Ver pacotes</Link>
          <Link to="/auth" className="btn-base btn-primary w-full">Criar meu QR</Link>
        </div>
      </section>
    </SitePage>
  );
}
