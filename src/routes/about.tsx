import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Sobre o TouristTalk — tradução em tempo real por QR Code" },
      {
        name: "description",
        content:
          "O TouristTalk é a plataforma de tradução de voz em tempo real da PagCar, criada para remover a barreira do idioma no atendimento presencial.",
      },
      { property: "og:title", content: "Sobre o TouristTalk" },
      {
        property: "og:description",
        content: "Quem somos e por que criamos a tradução por QR Code para o turismo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/about" }],
  }),
  component: About,
});

function About() {
  const { t } = useI18n();
  return (
    <SitePage>
      <PageIntro title={t("page.about.title")} />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <p className="text-lg text-muted-foreground">{t("page.about.body")}</p>
        <p className="mt-6 text-lg text-muted-foreground">{t("pitch.title")}</p>
      </section>
    </SitePage>
  );
}
