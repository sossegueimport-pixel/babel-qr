import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { SITE_LOCALES, useI18n } from "@/lib/i18n";
import { NICHES } from "@/lib/niches";
import { track } from "@/lib/analytics";
import { InstallButton } from "@/components/pwa/InstallPwa";
import { SalesAssistant } from "@/components/site/SalesAssistant";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useSessionHome } from "@/lib/core/navigation";

const NICHE_EN: Record<string, string> = {
  airbnb: "Airbnb & vacation rentals",
  hoteis: "Hotels & guesthouses",
  restaurantes: "Restaurants",
  quiosques: "Kiosks & beach vendors",
  receptivos: "Tours & local operators",
  transporte: "Transport & drivers",
  lojas: "Shops & retail",
  eventos: "Events",
};

function LocaleSwitch() {
  const { locale, setLocale } = useI18n();
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Language">
      {SITE_LOCALES.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLocale(l.code)}
          aria-pressed={locale === l.code}
          className={`rounded-full px-2.5 py-1 text-sm transition-colors ${
            locale === l.code
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <span aria-hidden="true">{l.flag}</span>
          <span className="sr-only">{l.label}</span>
        </button>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const { t, tx } = useI18n();
  const [open, setOpen] = useState(false);
  const { authenticated } = useSessionHome();

  const links = [
    { to: "/airbnb", label: tx("Airbnb", "Airbnb") },
    { to: "/hoteis", label: tx("Hotéis", "Hotels") },
    { to: "/solucoes", label: tx("Segmentos", "Industries") },
    { to: "/how-it-works", label: t("nav.how") },
    { to: "/vitrine", label: tx("Vitrine", "Directory") },
    { to: "/pricing", label: t("nav.pricing") },
  ] as const;


  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight">
          <span className="brand-gradient inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm text-primary-foreground shadow-sm">
            TT
          </span>
          <span className="flex flex-col leading-none">
            <span>
              Tourist<span className="text-primary">Talk</span>
            </span>
            <span className="text-[10px] font-semibold tracking-wide text-muted-foreground">
              {tx("27 Idiomas · Ecossistema ID Guardian", "27 Languages · ID Guardian Ecosystem")}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-sm font-semibold text-foreground" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <InstallButton
            surface="header"
            label={tx("Instalar app", "Install app")}
            className="btn-base btn-secondary hidden px-3 py-2 text-sm lg:inline-flex"
          />
          <LocaleSwitch />
          {authenticated ? (
            <Link to="/app" className="btn-base btn-primary hidden px-4 py-2 text-sm sm:inline-flex">
              {tx("Meu painel", "My dashboard")}
            </Link>
          ) : (
            <>
              <Link to="/auth" className="hidden text-sm font-medium sm:inline-flex">
                {t("nav.login")}
              </Link>
              <Link to="/auth" className="btn-base btn-primary hidden px-4 py-2 text-sm md:inline-flex">
                {t("nav.cta")}
              </Link>
            </>
          )}
          <button
            type="button"
            className="rounded-md border border-border px-3 py-2 text-sm md:hidden"
            aria-expanded={open}
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            ☰
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-border/60 px-5 py-3 md:hidden" aria-label="Mobile">
          <ul className="grid gap-3">
            {links.map((l) => (
              <li key={l.to}>
                <Link to={l.to} onClick={() => setOpen(false)} className="block text-base">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to={authenticated ? "/app" : "/auth"}
                onClick={() => setOpen(false)}
                className="btn-base btn-primary w-full"
              >
                {authenticated ? tx("Meu painel", "My dashboard") : t("nav.cta")}
              </Link>
            </li>
            <li>
              <InstallButton surface="mobile_menu" label={tx("Instalar o app", "Install the app")} className="btn-base btn-secondary w-full" />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

const PAGCAR_SERVICES = [
  { pt: "ID Guardian by PagCar (Identidade & QR Access)", en: "ID Guardian by PagCar (Digital Identity & QR Access)", url: "https://id-guardian.abacatedossantos.workers.dev/" },
  { pt: "PagCar (site oficial)", en: "PagCar (official site)", url: "https://pagcar.com.br/" },
  { pt: "Caixinha PagCar", en: "Caixinha PagCar (tips)", url: "https://caixinha.pagcar.com.br/" },
  { pt: "Vaquinha Online Pix", en: "Vaquinha Online Pix (crowdfunding)", url: "https://vaquinhaonlinepix.com.br/" },
  { pt: "Escala 5x2 Comércio", en: "Escala 5x2 (work schedules)", url: "https://escala5x2comercio.com.br/" },
  { pt: "Vitrine de Veículos PagCar", en: "PagCar Vehicle Showcase", url: "https://www.vitrine-de-veiculos-pagcar.com.br/" },
];

export function SiteFooter() {
  const { t, tx } = useI18n();
  return (
    <footer className="border-t border-border/60 bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-2 md:grid-cols-5">
        <div>
          <p className="font-display text-lg font-extrabold">
            Tourist<span className="text-primary">Talk</span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{t("footer.tagline")}</p>
        </div>
        <div>
          <p className="text-sm font-semibold">{t("footer.product")}</p>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <li><Link to="/how-it-works">{t("nav.how")}</Link></li>
            <li><Link to="/pricing">{t("nav.pricing")}</Link></li>
            <li><Link to="/vitrine">{tx("Vitrine", "Directory")}</Link></li>
            <li><Link to="/modo-viagem">{tx("Modo Viagem e offline", "Travel & offline mode")}</Link></li>
            <li><Link to="/demo">{t("demo.title")}</Link></li>
            <li><Link to="/auth">{t("nav.cta")}</Link></li>
            <li><Link to="/for-travelers">{t("nav.travelers")}</Link></li>
            <li><Link to="/comunicar">Como se comunicar em viagem (PT)</Link></li>
            <li>
              <Link to="/communicate" hrefLang="en">
                How to communicate abroad (EN)
              </Link>
            </li>
            <li>
              <Link to="/comunicarse" hrefLang="es">
                Cómo comunicarse de viaje (ES)
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold">{tx("Segmentos", "Industries")}</p>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            {NICHES.map((n) => (
              <li key={n.slug}>
                <Link
                  to={n.route}
                  onClick={() => track("segment_click", { segment: n.slug, from: "footer" })}
                >
                  {tx(n.title, NICHE_EN[n.slug] ?? n.title)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold">{tx("Destinos e situações", "Destinations & situations")}</p>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <li>
              <Link to="/$locale/$" params={{ locale: "pt-br", _splat: "paises/brasil" }}>
                Brasil
              </Link>
            </li>
            <li>
              <Link
                to="/$locale/$"
                params={{ locale: "pt-br", _splat: "paises/brasil/rio-de-janeiro" }}
              >
                Rio de Janeiro
              </Link>
            </li>
            <li>
              <Link
                to="/$locale/$"
                params={{ locale: "pt-br", _splat: "paises/brasil/foz-do-iguacu" }}
              >
                Foz do Iguaçu
              </Link>
            </li>
            <li>
              <Link to="/$locale/$" params={{ locale: "en", _splat: "countries/brazil" }} hrefLang="en">
                Brazil (English)
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold">{t("footer.company")}</p>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <li><Link to="/about">{t("page.about.title")}</Link></li>
            <li><Link to="/contact">{t("page.contact.title")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">{t("footer.legal")}</p>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <li><Link to="/privacy">{t("page.privacy.title")}</Link></li>
            <li><Link to="/terms">{t("page.terms.title")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto max-w-6xl border-t border-border/60 px-5 py-6">
        <p className="text-sm font-semibold">{tx("Ecossistema PagCar", "PagCar Ecosystem")}</p>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {PAGCAR_SERVICES.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                {tx(s.pt, s.en)}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          {tx(
            "TouristTalk é uma solução de atendimento multilíngue desenvolvida pela PagCar.",
            "TouristTalk is a multilingual guest service solution developed by PagCar.",
          )}
        </p>
      </div>
      <p className="px-5 pb-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} PagCar · TouristTalk. {t("footer.rights")}
      </p>
    </footer>
  );
}

export function SitePage({ children }: { children: ReactNode }) {
  const { tx } = useI18n();
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <ErrorBoundary
        name="sales-assistant"
        fallback={(reset) => (
          <button
            type="button"
            onClick={reset}
            className="fixed bottom-5 right-5 z-50 rounded-full border border-border bg-background px-4 py-3 text-sm shadow-lg"
          >
            {tx("Reabrir assistente", "Reopen assistant")}
          </button>
        )}
      >
        <SalesAssistant />
      </ErrorBoundary>
    </div>
  );
}

export function PageIntro({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <section className="surface-gradient border-b border-border/60">
      <div className="mx-auto max-w-4xl px-5 py-14">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-3 text-lg text-muted-foreground">{subtitle}</p>}
      </div>
    </section>
  );
}
