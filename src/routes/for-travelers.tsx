import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/for-travelers")({
  head: () => ({
    meta: [
      { title: "Para turistas — TouristTalk" },
      {
        name: "description",
        content:
          "Escaneie o QR Code do estabelecimento, fale no seu idioma e ouça a resposta traduzida. Sem app, sem cadastro, sem custo.",
      },
      { property: "og:title", content: "Para turistas — TouristTalk" },
      {
        property: "og:description",
        content: "Escaneie, fale e ouça. Tradução em tempo real, gratuita para quem viaja.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/for-travelers" }],
  }),
  component: ForTravelers,
});

function ForTravelers() {
  const { t, list } = useI18n();

  return (
    <SitePage>
      <PageIntro title={t("traveler.title")} subtitle={t("traveler.body")} />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <ol className="grid gap-3 sm:grid-cols-3">
          {list("traveler.steps").map((s, i) => (
            <li key={s} className="card-soft p-5 text-center">
              <p className="font-display text-3xl font-extrabold text-primary">{i + 1}</p>
              <p className="mt-2 font-bold tracking-wide">{s}</p>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-center text-muted-foreground">{t("traveler.free")}</p>

        <div className="mt-8 grid gap-3">
          <Link to="/demo" className="btn-base btn-primary w-full">
            {t("demo.cta")}
          </Link>
        </div>
      </section>
    </SitePage>
  );
}
