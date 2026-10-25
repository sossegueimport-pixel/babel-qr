import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Termos de uso — TouristTalk" },
      {
        name: "description",
        content:
          "Termos de uso da plataforma TouristTalk: assinatura do comerciante, limites de uso por plano e uso gratuito pelo turista.",
      },
      { property: "og:title", content: "Termos de uso — TouristTalk" },
      { property: "og:description", content: "Condições de uso e assinatura da plataforma TouristTalk." },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/terms" }],
  }),
  component: Terms,
});

const ITEMS_PT = [
  ["Quem contrata", "A assinatura é feita pelo estabelecimento junto à PagCar. O turista nunca paga nem contrata nada."],
  ["Cobrança", "No Brasil a cobrança é feita via Pix (Efí). Fora do Brasil, por cartão (Stripe), sempre em nome da PagCar."],
  ["Limites de uso", "Cada plano define minutos por mês, minutos por dia, duração máxima por sessão e sessões simultâneas."],
  ["Uso adequado", "O serviço não deve ser usado para conteúdo ilícito, assédio ou gravação clandestina de terceiros."],
  ["Disponibilidade", "A tradução depende de conexão à internet e do serviço de voz do provedor; indisponibilidades pontuais podem ocorrer."],
  ["Vitrine TouristTalk", "A vitrine pública mostra apenas estabelecimentos com minutos ativos, para que o turista sempre encontre o TouristTalk funcionando. Com 50 minutos ou menos o estabelecimento recebe alerta de recarga; com 10 minutos ou menos sai automaticamente da vitrine e volta sozinho após recarregar. A publicação exige aceite destes termos, e a moderação final é da administração."],
];

function Terms() {
  const { t } = useI18n();
  return (
    <SitePage>
      <PageIntro title={t("page.terms.title")} />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <ul className="grid gap-4">
          {ITEMS_PT.map(([title, body]) => (
            <li key={title} className="card-soft p-5">
              <h2 className="font-bold">{title}</h2>
              <p className="mt-1 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </section>
    </SitePage>
  );
}
