import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";
import { listPlansForCountry } from "@/lib/billing.functions";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Planos e preços — Talk Global QR Translator" },
      {
        name: "description",
        content:
          "Planos mensais por país e moeda para estabelecimentos. O comerciante paga; o turista nunca paga nada.",
      },
      { property: "og:title", content: "Planos e preços — Talk Global" },
      {
        property: "og:description",
        content: "Escolha o plano do seu estabelecimento em Pix (Brasil) ou cartão (internacional).",
      },
    ],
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
  const fetchPlans = useServerFn(listPlansForCountry);

  const { data, isLoading } = useQuery({
    queryKey: ["public-plans", country],
    queryFn: () => fetchPlans({ data: { country } }),
  });

  return (
    <SitePage>
      <PageIntro title={t("pricing.title")} subtitle={t("pricing.subtitle")} />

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

        {!isLoading && (data?.plans?.length ?? 0) === 0 && (
          <p className="mt-8 text-muted-foreground">{t("pricing.empty")}</p>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {(data?.plans ?? []).map((plan) => (
            <article key={plan.id} className="card-soft flex flex-col gap-3 p-6">
              <h2 className="font-display text-xl font-extrabold">{plan.name}</h2>
              <p className="text-3xl font-extrabold">
                {money(plan.amountCents, plan.currency, locale)}
                <span className="text-base font-medium text-muted-foreground">
                  {t("pricing.perMonth")}
                </span>
              </p>
              <ul className="grid gap-1.5 text-sm text-muted-foreground">
                <li>{plan.monthlyMinutes} {t("pricing.minutes")}</li>
                <li>{plan.dailyMinutes} {t("pricing.daily")}</li>
                <li>{plan.maxSessionMinutes} {t("pricing.session")}</li>
                <li>{plan.maxConcurrentSessions} {t("pricing.concurrent")}</li>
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
