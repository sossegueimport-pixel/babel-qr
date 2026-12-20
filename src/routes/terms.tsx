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
          "Condições de uso do TouristTalk: minutos pré-pagos para estabelecimentos, atendimento gratuito ao turista e critérios de participação na vitrine pública.",
      },
      { property: "og:title", content: "Termos de uso — TouristTalk" },
      { property: "og:description", content: "Minutos pré-pagos, uso adequado e participação dos estabelecimentos na vitrine TouristTalk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/terms" }],
  }),
  component: Terms,
});

const ITEMS_PT = [
  ["Última atualização", "Dezembro de 2026 — modelo pré-pago sem assinatura, operado pela PagCar."],
  ["Quem contrata", "O cadastro é gratuito e sem cartão. O QR Code do estabelecimento é liberado ao ativar um pacote pré-pago de minutos (tabela única exibida em /pricing). O turista não paga nada para ser atendido pelo QR Code do estabelecimento; caso deseje usar o Intérprete de Bolso particular, pode adquirir pacotes pré-pagos na mesma tabela."],
  ["Cobrança", "Os pacotes são pré-pagos, sem mensalidade e sem renovação automática. No Brasil o pagamento ocorre via Pix ou cartão; fora do Brasil, via cartão (Stripe), sempre em nome da PagCar."],
  ["Uso adequado", "O serviço não deve ser usado para conteúdo ilícito, assédio ou gravação clandestina de terceiros."],
  ["Disponibilidade e limitações", "A tradução depende de conexão à internet (salvo pacotes offline habilitados) e dos provedores de voz; indisponibilidades pontuais podem ocorrer. O TouristTalk atua como camada tecnológica de comunicação, sem garantia absoluta contra falhas de rede ou interpretação."],
  ["Vitrine TouristTalk", "A vitrine pública mostra apenas estabelecimentos com minutos ativos. Com 50 minutos ou menos o estabelecimento recebe alerta de recarga; com 10 minutos ou menos sai automaticamente da vitrine e retorna após recarregar. A publicação exige aceite destes termos e moderação da administração. Suporte: contato@pagcar.com.br."],
];

const ITEMS_EN = [
  ["Last updated", "December 2026 — prepaid model with no subscription, operated by PagCar."],
  ["Who contracts", "Sign-up is free with no card required. Business QR Codes are unlocked upon activating a prepaid minute package (unified pricing table at /pricing). Tourists never pay when scanning a business QR Code; travelers who want the personal Pocket Interpreter may purchase prepaid minute packs from the same table."],
  ["Billing", "All packages are prepaid with no monthly fee and no automatic renewal. Payments are processed via Pix or card in Brazil and via card (Stripe) internationally, billed under PagCar."],
  ["Acceptable use", "The service may not be used for unlawful content, harassment, or covert recording of third parties."],
  ["Availability", "Translation depends on internet connectivity (except enabled offline packs) and speech providers; occasional interruptions may occur."],
  ["TouristTalk Directory", "The public directory lists only businesses with active minute balances. Businesses are alerted at 50 minutes or less and paused from the directory at 10 minutes or less until topped up. Support: contato@pagcar.com.br."],
];

function Terms() {
  const { t, locale } = useI18n();
  const items = locale.startsWith("pt") ? ITEMS_PT : ITEMS_EN;
  return (
    <SitePage>
      <PageIntro title={t("page.terms.title")} />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <ul className="grid gap-4">
          {items.map(([title, body]) => (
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
