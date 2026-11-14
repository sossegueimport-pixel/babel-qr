import { createFileRoute } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import { NichePageView } from "@/components/site/NichePage";
import { nicheBySlug, nicheJsonLd } from "@/lib/niches";

const niche = nicheBySlug("restaurantes");

const SITE = "https://touristtalk.com.br";
const PAGE_URL = `${SITE}/restaurantes`;
const IMG_PATH = "/touristtalk-restaurants-multilingual-communication-international-tourists.jpg";
const IMAGE_URL = `${SITE}${IMG_PATH}`;
const OG_IMAGE_URL = `${SITE}/touristtalk-restaurants-multilingual-communication-og.jpg`;
const TITLE = "Comunicação Multilíngue por QR Code para Restaurantes e Bares — TouristTalk";
const OG_TITLE = "TouristTalk: Atenda turistas estrangeiros no idioma deles no seu restaurante";
const DESCRIPTION =
  "Atenda clientes internacionais no seu restaurante pelo navegador do celular, sem aplicativo: boas-vindas, pedido, cardápio, ingredientes e pagamento.";
const IMAGE_ALT =
  "TouristTalk — Serve every guest in their language: multilingual restaurant communication for international tourists";
const CAPTION =
  "Multilingual communication for restaurants, cafés and bars serving international tourists.";

const MOMENTS = [
  { t: "Boas-vindas", d: "Receba o turista na chegada, sem barreira de idioma." },
  { t: "Pedido e cardápio", d: "Explique pratos, sugestões e anote pedidos com clareza." },
  { t: "Ingredientes", d: "Tire dúvidas sobre ingredientes, alergias e restrições alimentares." },
  { t: "Pagamento", d: "Explique a conta, taxa de serviço e formas de pagamento." },
];

const CAMPAIGN = [
  { lang: "pt-BR", label: "Português", title: "Atenda turistas estrangeiros no idioma deles com o TouristTalk", text: "O TouristTalk facilita a comunicação entre funcionários e turistas que falam idiomas diferentes, diretamente pelo navegador dos celulares, sem precisar instalar um aplicativo. Do primeiro atendimento ao pedido, às dúvidas sobre o cardápio e ao pagamento, a comunicação fica mais acessível para quem visita o Brasil." },
  { lang: "en", label: "English", title: "Serve Every Guest in Their Language with TouristTalk", text: "TouristTalk helps restaurants communicate with tourists who speak different languages, directly through their smartphones and web browsers — no app installation required. From welcoming guests and taking orders to explaining menu items, ingredients and payment details, clearer communication can help create a more welcoming restaurant experience." },
  { lang: "es", label: "Español", title: "Recibe a cada cliente en su idioma con TouristTalk", text: "TouristTalk facilita la comunicación entre el personal y los clientes que hablan diferentes idiomas, directamente desde el navegador de sus teléfonos, sin necesidad de instalar una aplicación. Desde la bienvenida y los pedidos hasta las preguntas sobre el menú, los ingredientes y el pago, comunicarse puede ser mucho más sencillo." },
  { lang: "it", label: "Italiano", title: "Accogli ogni ospite nella sua lingua con TouristTalk", text: "TouristTalk facilita la comunicazione tra il personale e i clienti che parlano lingue diverse, direttamente dal browser dei loro smartphone, senza installare un'app. Dall'accoglienza agli ordini, dalle domande sul menu alle informazioni sul pagamento, comunicare diventa più semplice." },
  { lang: "fr", label: "Français", title: "Accueillez chaque client dans sa langue avec TouristTalk", text: "TouristTalk aide le personnel et les clients à communiquer lorsqu'ils parlent des langues différentes, directement depuis le navigateur de leurs smartphones, sans installer d'application. Accueil, commandes, questions sur le menu, ingrédients et paiement : une communication plus accessible contribue à un accueil plus agréable." },
  { lang: "de", label: "Deutsch", title: "Begrüßen Sie jeden Gast in seiner Sprache – mit TouristTalk", text: "TouristTalk unterstützt die Kommunikation zwischen Servicepersonal und Gästen, die unterschiedliche Sprachen sprechen – direkt über den Browser ihrer Smartphones, ohne App-Installation. Von der Begrüßung über die Bestellung und Fragen zur Speisekarte bis hin zur Bezahlung: Verständigung wird einfacher." },
  { lang: "zh", label: "中文", title: "TouristTalk：让每位顾客都能用自己的语言沟通", text: "TouristTalk 帮助餐厅员工与使用不同语言的游客进行沟通，只需通过各自手机的浏览器即可使用，无需安装应用程序。从迎宾、点餐，到了解菜单、食材和付款信息，让餐厅服务沟通更加便捷。" },
  { lang: "ru", label: "Русский", title: "TouristTalk — общайтесь с каждым гостем на его языке", text: "TouristTalk облегчает общение между персоналом и гостями, говорящими на разных языках. Сервис работает прямо в браузере смартфона, без необходимости устанавливать приложение. Приветствие, заказ, вопросы о меню и ингредиентах, информация об оплате — общение становится проще." },
];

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
    {
      "@type": "ImageObject",
      "@id": `${IMAGE_URL}#image`,
      url: IMAGE_URL,
      contentUrl: IMAGE_URL,
      width: 1376,
      height: 768,
      caption: CAPTION,
      name: "TouristTalk Multilingual Restaurant Communication for International Tourists",
    },
  ],
};

export const Route = createFileRoute("/restaurantes")({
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
            src={IMG_PATH}
            alt={IMAGE_ALT}
            title="TouristTalk Multilingual Restaurant Communication for International Tourists"
            width={1376}
            height={768}
            loading="eager"
            fetchPriority="high"
            className="h-auto w-full"
          />
          <figcaption className="px-4 py-3 text-sm text-muted-foreground">
            Comunicação multilíngue para restaurantes, bares e cafés que recebem turistas internacionais.
          </figcaption>
        </figure>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MOMENTS.map((m) => (
            <div key={m.t} className="rounded-xl border border-border bg-card p-4">
              <h2 className="font-semibold text-foreground">{m.t}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{m.d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <h2 className="text-xl font-semibold text-foreground">For international restaurants</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CAMPAIGN.map((c) => (
            <article key={c.lang} lang={c.lang} className="rounded-lg border border-border bg-card p-4 text-sm">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{c.label}</p>
              <h3 className="mt-1 font-semibold text-foreground">{c.title}</h3>
              <p className="mt-2 text-muted-foreground">{c.text}</p>
            </article>
          ))}
        </div>
      </section>
    </SitePage>
  ),
});
