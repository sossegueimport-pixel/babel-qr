import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "Como funciona — TouristTalk" },
      {
        name: "description",
        content:
          "Crie um QR Code, coloque no seu balcão e atenda turistas em qualquer idioma com tradução de voz em tempo real.",
      },
      { property: "og:title", content: "Como funciona — TouristTalk" },
      {
        property: "og:description",
        content: "Do QR Code à conversa traduzida em tempo real, em seis passos simples.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/how-it-works" }],
  }),
  component: HowItWorks,
});

function HowItWorks() {
  const { t } = useI18n();
  const steps = [1, 2, 3, 4, 5, 6];

  return (
    <SitePage>
      <PageIntro title={t("how.title")} subtitle={t("pitch.body")} />
      <section className="mx-auto max-w-4xl px-5 py-12">
        <ol className="grid gap-4 sm:grid-cols-2">
          {steps.map((n) => (
            <li key={n} className="card-soft p-5">
              <span className="brand-gradient inline-flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                {n}
              </span>
              <h2 className="mt-3 text-lg font-bold">{t(`how.${n}.t`)}</h2>
              <p className="mt-1 text-muted-foreground">{t(`how.${n}.d`)}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <Link to="/demo" className="btn-base btn-secondary w-full">
            {t("demo.cta")}
          </Link>
          <Link to="/auth" className="btn-base btn-primary w-full">
            {t("merchant.cta")}
          </Link>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Vai viajar?{" "}
          <Link to="/modo-viagem" className="text-primary underline">
            Veja o Modo Viagem e a cobertura offline
          </Link>
        </p>
      </section>
    </SitePage>
  );
}
