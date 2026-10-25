import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/for-business")({
  head: () => ({
    meta: [
      { title: "Para o seu negócio — TouristTalk" },
      {
        name: "description",
        content:
          "Atenda turistas de qualquer país sem contratar intérpretes. Um QR Code no balcão e tradução de voz em tempo real.",
      },
      { property: "og:title", content: "Para o seu negócio — TouristTalk" },
      {
        property: "og:description",
        content: "Hotéis, restaurantes, quiosques, guias e lojas atendendo em qualquer idioma.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/for-business" }],
  }),
  component: ForBusiness,
});

function ForBusiness() {
  const { t, list } = useI18n();

  return (
    <SitePage>
      <PageIntro title={t("merchant.title")} subtitle={t("pitch.title")} />

      <section className="mx-auto max-w-4xl px-5 py-12">
        <ol className="grid gap-3 sm:grid-cols-3">
          {list("merchant.steps").map((step, i) => (
            <li key={step} className="card-soft flex items-center gap-3 p-4">
              <span className="brand-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span className="font-medium">{step}</span>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-2xl font-bold">{t("segments.title")}</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {list("segments.list").map((s) => (
            <li
              key={s}
              className="rounded-full border border-border bg-muted/40 px-3 py-1.5 text-sm text-muted-foreground"
            >
              {s}
            </li>
          ))}
        </ul>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <Link to="/pricing" className="btn-base btn-secondary w-full">
            {t("nav.pricing")}
          </Link>
          <Link to="/auth" className="btn-base btn-primary w-full">
            {t("merchant.cta")}
          </Link>
        </div>
      </section>
    </SitePage>
  );
}
