import { createFileRoute, Link } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Talk Global — tradução de voz em tempo real por QR Code" },
      {
        name: "description",
        content:
          "Um QR Code transforma seu negócio em um ponto de atendimento multilíngue. O turista escaneia, escolhe o idioma e conversa — sem app e sem cadastro.",
      },
      { property: "og:title", content: "Talk Global — um QR Code, todos os idiomas" },
      {
        property: "og:description",
        content: "Tradução de voz em tempo real para hotéis, restaurantes, guias e lojas em qualquer país.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { t, list } = useI18n();

  return (
    <SitePage>
      <section className="surface-gradient border-b border-border/60">
        <div className="mx-auto max-w-4xl px-5 py-16 text-center">
          <p className="font-display text-sm font-bold uppercase tracking-widest text-primary">
            {t("hero.badge")}
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">
            🌎 {t("hero.title")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            {t("hero.subtitle")}
          </p>
          <div className="mx-auto mt-8 grid max-w-md gap-3 sm:grid-cols-2">
            <Link to="/auth" className="btn-base btn-primary w-full">
              {t("hero.ctaMerchant")}
            </Link>
            <Link to="/for-travelers" className="btn-base btn-secondary w-full">
              {t("hero.ctaTourist")}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-14 text-center">
        <h2 className="text-2xl font-bold sm:text-3xl">{t("pitch.title")}</h2>
        <p className="mt-3 text-lg text-muted-foreground">{t("pitch.body")}</p>
      </section>

      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">{t("how.title")}</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <li key={n} className="card-soft p-5">
                <span className="brand-gradient inline-flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                  {n}
                </span>
                <h3 className="mt-3 font-bold">{t(`how.${n}.t`)}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t(`how.${n}.d`)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 text-center">
            <Link to="/how-it-works" className="text-sm font-medium underline">
              {t("nav.how")}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-14 text-center">
        <h2 className="text-2xl font-bold sm:text-3xl">{t("demo.title")}</h2>
        <p className="mt-3 text-muted-foreground">{t("demo.body")}</p>
        <Link to="/demo" className="btn-base btn-primary mx-auto mt-6 inline-flex px-8">
          {t("demo.cta")}
        </Link>
      </section>

      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">{t("segments.title")}</h2>
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {list("segments.list").map((s) => (
              <li
                key={s}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground"
              >
                {s}
              </li>
            ))}
          </ul>
          <div className="mx-auto mt-10 grid max-w-md gap-3 sm:grid-cols-2">
            <Link to="/pricing" className="btn-base btn-secondary w-full">
              {t("nav.pricing")}
            </Link>
            <Link to="/auth" className="btn-base btn-primary w-full">
              {t("merchant.cta")}
            </Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
