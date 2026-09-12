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

        {(data?.plans ?? [])
          .filter((plan) => plan.kind === "pass")
          .map((plan) => (
            <article
              key={plan.id}
              className="card-soft mt-8 grid gap-3 border-2 border-primary p-6 md:grid-cols-[1fr_auto] md:items-center"
            >
              <div className="grid gap-2">
                <span className="w-fit rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase text-primary-foreground">
                  {locale.startsWith("pt") ? "Comece sem assinatura" : "Start without a subscription"}
                </span>
                <h2 className="font-display text-2xl font-extrabold">{plan.name}</h2>
                <p className="text-muted-foreground">
                  {locale.startsWith("pt")
                    ? `Acesso por ${plan.durationHours ?? 24}h, com ${plan.monthlyMinutes} minutos incluídos e até ${plan.maxSessionMinutes} minutos por atendimento.`
                    : `${plan.durationHours ?? 24}h of access, ${plan.monthlyMinutes} minutes included, up to ${plan.maxSessionMinutes} minutes per conversation.`}
                </p>
              </div>
              <div className="grid gap-2 md:justify-items-end">
                <p className="text-3xl font-extrabold">
                  {money(plan.amountCents, plan.currency, locale)}
                  <span className="text-base font-medium text-muted-foreground">
                    {locale.startsWith("pt") ? " / 24h" : " / 24h"}
                  </span>
                </p>
                <Link to="/auth" className="btn-base btn-primary">
                  {t("pricing.cta")}
                </Link>
              </div>
            </article>
          ))}

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {(data?.plans ?? [])
            .filter((plan) => plan.kind !== "pass")
            .map((plan) => (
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
