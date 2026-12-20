import { TouristFreeDemo } from "@/components/site/TouristFreeDemo";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";
import { listMinutePackagesForCountry, startPackagePurchase } from "@/lib/billing.functions";
import { supabase } from "@/integrations/supabase/client";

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
  // Sugere o país pelo navegador (o visitante pode trocar). Fora da lista → USD.
  useEffect(() => {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const l of langs) {
      const region = l.split("-")[1]?.toUpperCase();
      if (region && (COUNTRIES as readonly string[]).includes(region)) return setCountry(region);
    }
    const base = (langs[0] ?? "pt").slice(0, 2).toLowerCase();
    const map: Record<string, string> = { pt: "BR", en: "US", es: "ES", fr: "FR", it: "IT", de: "DE" };
    setCountry(map[base] ?? "US");
  }, []);
  const fetchPackages = useServerFn(listMinutePackagesForCountry);
  const pt = locale.startsWith("pt");

  const { data, isLoading } = useQuery({
    queryKey: ["public-packages", country],
    queryFn: () => fetchPackages({ data: { country } }),
  });
  const navigate = useNavigate();
  const [buying, setBuying] = useState<string | null>(null);
  const [buyError, setBuyError] = useState<string | null>(null);

  // Logado: abre o checkout direto. Visitante: entra e volta para concluir.
  const buy = async (packageCode: string) => {
    setBuyError(null);
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) {
      window.sessionStorage.setItem("tt_pending_package", packageCode);
      void navigate({ to: "/auth", search: { next: "/pricing" } });
      return;
    }
    setBuying(packageCode);
    try {
      const r = await startPackagePurchase({
        data: { packageCode, scope: "personal", returnUrl: `${window.location.origin}/app` },
      });
      if (r.success && r.checkoutUrl) {
        window.location.href = r.checkoutUrl;
        return;
      }
      setBuyError(r.success ? "Não foi possível abrir o pagamento." : r.userMessage);
    } catch {
      setBuyError("Não foi possível abrir o pagamento. Tente novamente.");
    }
    setBuying(null);
  };

  useEffect(() => {
    const pending = window.sessionStorage.getItem("tt_pending_package");
    if (!pending) return;
    void supabase.auth.getSession().then(({ data: s }) => {
      if (!s.session) return;
      window.sessionStorage.removeItem("tt_pending_package");
      void buy(pending);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SitePage>
      <PageIntro
        title={pt ? "Recarga de minutos" : "Minute top-ups"}
        subtitle={
          pt
            ? "Você compra minutos de tradução quando precisar. Sem assinatura, sem mensalidade e sem renovação automática. Preço na sua moeda, pague com Pix, cartão, Apple Pay ou Google Pay."
            : "Buy translation minutes whenever you need them. No subscription, no monthly fee, no auto-renewal. Prices in your currency; pay by card, Apple Pay or Google Pay."
        }
      />

      <TouristFreeDemo surface="pricing" />

      <section className="mx-auto max-w-5xl px-5 py-12">
        <p className="mb-6 rounded-lg border border-primary/30 bg-primary/10 p-4 text-center text-sm font-medium text-foreground">
          {pt
            ? "Cadastro grátis, sem cartão. O QR Code do seu comércio e o intérprete de bolso são liberados ao ativar um pacote de minutos abaixo — tabela oficial única, sem assinatura."
            : "Free sign-up, no card required. Your business QR Code and pocket interpreter are unlocked when you activate a minute package below — one unified table, no subscription."}
        </p>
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
              <button
                type="button"
                disabled={buying !== null}
                onClick={() => void buy(pkg.code)}
                className="btn-base btn-primary mt-auto w-full disabled:opacity-60"
              >
                {buying === pkg.code ? (pt ? "Abrindo pagamento…" : "Opening checkout…") : t("pricing.cta")}
              </button>
            </article>
          ))}
        </div>

        {buyError && <p role="alert" className="mt-6 text-sm text-destructive">{buyError}</p>}
        <p className="mt-8 text-sm text-muted-foreground">{t("traveler.free")}</p>
      </section>
    </SitePage>
  );
}
