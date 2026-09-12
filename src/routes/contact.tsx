import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contato — Talk Global QR Translator" },
      {
        name: "description",
        content: "Fale com a equipe da Talk Global sobre planos, implantação e suporte para o seu estabelecimento.",
      },
      { property: "og:title", content: "Contato — Talk Global" },
      { property: "og:description", content: "Suporte e comercial da plataforma Talk Global." },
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
            <a className="font-medium underline" href="mailto:suporte@talkglobal.app">
              suporte@talkglobal.app
            </a>
          </li>
          <li>
            <span className="text-muted-foreground">Comercial: </span>
            <a className="font-medium underline" href="mailto:comercial@talkglobal.app">
              comercial@talkglobal.app
            </a>
          </li>
        </ul>
      </section>
    </SitePage>
  );
}
