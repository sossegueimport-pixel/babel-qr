import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";
import { listMinutePackagesForCountry } from "@/lib/billing.functions";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Recarga de minutos — TouristTalk" },
      {
        name: "description",
        content:
          "Pacotes pré-pagos de minutos de tradução por país e moeda. Sem assinatura e sem renovação automática: o turista nunca paga nada.",
      },
      { property: "og:title", content: "Recarga de minutos — TouristTalk" },
      {
        property: "og:description",
        content:
          "Compre minutos de tradução quando precisar, em Pix ou cartão. Sem mensalidade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/pricing" }],
  }),
  component: Pricing,
});

const COUNTRIES = ["BR", "US", "GB", "FR", "ES", "IT", "DE", "PT", "MX", "AR"] as const;

function money(cents: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

function Pricing() {
  const { t, locale } = useI18n();
  const [country, setCountry] = useState<string>("BR");
  const fetchPackages = useServerFn(listMinutePackagesForCountry);
  const pt = locale.startsWith("pt");

  const { data, isLoading } = useQuery({
    queryKey: ["public-packages", country],
    queryFn: () => fetchPackages({ data: { country } }),
  });

  return (
    <SitePage>
      <PageIntro
        title={pt ? "Recarga de minutos" : "Minute top-ups"}
        subtitle={
          pt
            ? "Você compra minutos de tradução quando precisar. Sem assinatura, sem mensalidade e sem renovação automática."
            : "Buy translation minutes whenever you need them. No subscription, no monthly fee, no auto-renewal."
        }
      />

      <section className="mx-auto max-w-5xl px-5 py-12">
        <label className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">{t("pricing.country")}</span>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-2"
          >
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        {isLoading && <p className="mt-8 text-muted-foreground">{t("pricing.loading")}</p>}

        {!isLoading && (data?.packages?.length ?? 0) === 0 && (
          <p className="mt-8 text-muted-foreground">{t("pricing.empty")}</p>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {(data?.packages ?? []).map((pkg) => (
            <article
              key={pkg.id}
              className={`card-soft flex flex-col gap-3 p-6 ${
                pkg.featured ? "border-2 border-primary" : ""
              }`}
            >
              <h2 className="font-display text-xl font-extrabold">{pkg.name}</h2>
              <p className="text-3xl font-extrabold">
                {money(pkg.amountCents, pkg.currency, locale)}
              </p>
              <ul className="grid gap-1.5 text-sm text-muted-foreground">
                <li>
                  {pkg.minutes} {pt ? "minutos de tradução" : "translation minutes"}
                </li>
                <li>
                  {money(pkg.amountCents / pkg.minutes, pkg.currency, locale)}{" "}
                  {pt ? "por minuto" : "per minute"}
                </li>
                <li>{pt ? "Pagamento único" : "One-time payment"}</li>
              </ul>
              <Link to="/auth" className="btn-base btn-primary mt-auto w-full">
                {t("pricing.cta")}
              </Link>
            </article>
          ))}
        </div>

        <p className="mt-8 text-sm text-muted-foreground">{t("traveler.free")}</p>
      </section>
    </SitePage>
  );
}
