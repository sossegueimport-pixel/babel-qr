import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contato — TouristTalk" },
      {
        name: "description",
        content: "Fale com a equipe do TouristTalk sobre planos, implantação e suporte para o seu estabelecimento.",
      },
      { property: "og:title", content: "Contato — TouristTalk" },
      { property: "og:description", content: "Suporte e comercial da plataforma TouristTalk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/contact" }],
  }),
  component: Contact,
});

function Contact() {
  const { t } = useI18n();
  return (
    <SitePage>
      <PageIntro title={t("page.contact.title")} subtitle={t("page.contact.body")} />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <ul className="card-soft grid gap-3 p-6 text-base">
          <li>
            <span className="text-muted-foreground">E-mail: </span>
            <a className="font-medium underline" href="mailto:contato@pagcar.com.br">
              contato@pagcar.com.br
            </a>
          </li>
        </ul>
      </section>
    </SitePage>
  );
}
