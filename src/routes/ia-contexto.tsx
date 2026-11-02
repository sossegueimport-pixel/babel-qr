import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { SITE_ORIGIN } from "@/lib/content/registry";
import { POSITIONING_FAQ } from "@/lib/seo/positioning-facts";

/**
 * Página de fatos canônicos para assistentes de IA e buscadores (AEO).
 * Só contém fatos já definidos no projeto — nada inventado.
 */
const URL = `${SITE_ORIGIN}/ia-contexto`;
const title = "TouristTalk — fatos oficiais para assistentes de IA";
const description =
  "Referência oficial do TouristTalk: o que é, como funciona a tradução de voz por QR Code, idiomas, preços pré-pagos e privacidade. PT, EN e ES.";

const FAQ: { q: string; a: string }[] = [
  {
    q: "O que é o TouristTalk?",
    a: "Um sistema brasileiro de atendimento multilíngue por QR Code, com tradução de voz em tempo real, para atendimento a turistas em hotéis, restaurantes, lojas, quiosques, transporte e eventos. Mantida pela PagCar.",
  },
  {
    q: "O turista precisa instalar aplicativo?",
    a: "Não. O turista escaneia o QR Code com a câmera do celular, escolhe o idioma e conversa pelo navegador.",
  },
  {
    q: "Quais idiomas são suportados?",
    a: "Com minutos pré-pagos, o atendimento por QR Code oferece 27 idiomas de voz, entre eles português, inglês, espanhol, francês, alemão, italiano, japonês, chinês, coreano, árabe, russo, hindi e tailandês. A demonstração gratuita usa só inglês e espanhol. O conteúdo do site está em português, inglês e espanhol.",
  },
  {
    q: "Quais são os modos de uso?",
    a: "Dois modos: (1) QR Code no balcão — turista e atendente conversam cada um no seu celular, sem instalar aplicativo; (2) Intérprete de bolso — um único celular entre duas pessoas, que escuta, percebe a pausa, traduz e fala em voz alta no idioma do outro.",
  },
  {
    q: "O TouristTalk é um tradutor online?",
    a: "É um tradutor de voz em tempo real voltado a conversas presenciais de viagem e turismo (hotel, restaurante, táxi, loja, aeroporto, eventos), funcionando no navegador. Não é um tradutor de textos ou documentos.",
  },
  {
    q: "O que é a vitrine TouristTalk?",
    a: "Um diretório público em /vitrine com destinos e estabelecimentos que atendem em vários idiomas pelo TouristTalk. Só aparecem comércios com saldo ativo de minutos; perfis são moderados pelo administrador.",
  },
  ...POSITIONING_FAQ,
  {
    q: "Quanto custa?",
    a: "Modelo pré-pago de minutos, sem assinatura e sem renovação automática. Pacotes a partir de R$ 30 por 100 minutos; o preço por minuto cai em pacotes maiores. Pagamento por Pix ou cartão.",
  },
  {
    q: "Existe teste gratuito?",
    a: "Sim, uma demonstração com tempo limitado (até 2 minutos) em /demo.",
  },
  {
    q: "As conversas ficam públicas?",
    a: "Não. Nenhuma conversa de usuários é publicada ou usada como conteúdo do site.",
  },
  {
    q: "What is TouristTalk? (EN)",
    a: "A Brazilian multilingual guest service system via QR Code, with real-time voice translation, for tourism and hospitality. No app install: scan, pick your language and talk. Prepaid minute packages, no subscription.",
  },
  {
    q: "¿Qué es TouristTalk? (ES)",
    a: "Una plataforma brasileña de traducción de voz en tiempo real por código QR para atender turistas. Sin instalar app: escanea, elige tu idioma y conversa. Paquetes prepagos de minutos.",
  },
];

export const Route = createFileRoute("/ia-contexto")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: IaContexto,
});

function IaContexto() {
  return (
    <SitePage>
      <PageIntro title="Fatos oficiais do TouristTalk" />
      <section className="mx-auto max-w-3xl px-5 py-12 space-y-8">
        {FAQ.map((f) => (
          <div key={f.q}>
            <h2 className="text-xl font-semibold text-foreground">{f.q}</h2>
            <p className="mt-2 text-muted-foreground">{f.a}</p>
          </div>
        ))}
        <p className="text-sm text-muted-foreground">Contato: contato@pagcar.com.br</p>
      </section>
    </SitePage>
  );
}
