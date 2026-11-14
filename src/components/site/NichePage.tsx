import { Link } from "@tanstack/react-router";
import { COMPARISON, NICHES, SEGMENT_LINK_LABELS, type Niche } from "@/lib/niches";
import { ArrowRight } from "lucide-react";
import { track } from "@/lib/analytics";
import { useI18n } from "@/lib/i18n";
import { SEGMENT_CONTEXT } from "@/lib/seo/segment-context";
import { CategoryPositioning } from "@/components/site/CategoryPositioning";

export function NichePageView({ niche: original }: { niche: Niche }) {
  const { locale, tx } = useI18n();
  const niche = locale === "en" ? { ...original, ...original.en } : original;
  const context = SEGMENT_CONTEXT[niche.slug];
  const related = NICHES.filter((n) => n.slug !== niche.slug);
  return (
    <>
      <section className="surface-gradient border-b border-border/60">
        <div className="mx-auto max-w-4xl px-5 py-14">
          <nav aria-label={tx("Segmentos de atendimento", "Service industries")} className="mb-8 flex flex-wrap gap-x-4 gap-y-3 border-b border-border pb-5 text-sm">
            {NICHES.map((n) => <Link key={n.slug} to={n.route} aria-current={n.slug === niche.slug ? "page" : undefined} className={n.slug === niche.slug ? "font-bold text-primary underline underline-offset-4" : "text-muted-foreground hover:text-primary hover:underline"}>{tx(n.title, SEGMENT_LINK_LABELS[n.slug]?.title ?? n.title)}</Link>)}
          </nav>
          <p className="font-display text-sm font-bold uppercase tracking-widest text-primary">
            {niche.title}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{niche.h1}</h1>
          <p className="mt-4 text-lg text-muted-foreground">{context ? tx(context.intro.pt, context.intro.en) : niche.metaDescription}</p>
          <div className="mt-8 grid max-w-md gap-3 sm:grid-cols-2">
            <Link to="/auth" className="btn-base btn-primary w-full">
              {niche.cta}
            </Link>
            <Link to="/demo" className="btn-base btn-secondary w-full">
              {tx("Testar a demonstração", "Try the demo")}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-12">
        <h2 className="text-2xl font-bold">{niche.intent}</h2>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="card-soft p-5">
            <h3 className="font-bold">{niche.pain.heading}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{niche.pain.body}</p>
          </article>
          <article className="card-soft p-5">
            <h3 className="font-bold">{niche.solution.heading}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{niche.solution.body}</p>
          </article>
          <article className="card-soft p-5">
            <h3 className="font-bold">{niche.value.heading}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{niche.value.body}</p>
          </article>
        </div>

        <ul className="mt-6 flex flex-wrap gap-2">
          {niche.solution.keywords.map((k) => (
            <li
              key={k}
              className="rounded-full border border-border bg-muted/40 px-3 py-1.5 text-sm text-muted-foreground"
            >
              {k}
            </li>
          ))}
        </ul>

        <p className="mt-8 rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          {tx("Cadastro grátis. O estabelecimento compra minutos pré-pagos, sem mensalidade nem renovação automática. O atendimento por QR é gratuito para o turista e não exige aplicativo.", "Free sign-up. The business buys prepaid minutes, with no subscription or automatic renewal. QR-code service is free for guests and requires no app.")}{" "}
          <Link to="/pricing" className="underline">
            {tx("Ver preços", "See pricing")}
          </Link>
          .
        </p>
      </section>

      {context && (
        <section className="border-y border-border/60">
          <div className="mx-auto max-w-4xl px-5 py-12">
            <h2 className="text-2xl font-bold">{tx("Onde colocar seu QR Code", "Where to place your QR code")}</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-3">
              {context.placements.map((item) => <li key={item.pt} className="border-l-2 border-primary pl-4 text-muted-foreground">{tx(item.pt, item.en)}</li>)}
            </ul>
            <p className="mt-6 text-sm text-muted-foreground">{tx("As duas pontas precisam de internet. O atendimento começa quando alguém disponível aceita o chamado; o sistema não garante atendimento 24 horas nem conversas ilimitadas por atendente.", "Both sides need internet. Service starts when an available person accepts the request; the system does not guarantee 24-hour service or unlimited conversations per staff member.")}</p>
            <Link to="/how-it-works" hash="atendimento-remoto" className="mt-4 inline-block font-medium text-primary underline">{tx("Como funciona o atendimento remoto", "How remote service works")}</Link>
          </div>
        </section>
      )}

      <CategoryPositioning />

      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-12">
          <h2 className="text-2xl font-bold">{tx("Alternativas e TouristTalk", "Alternatives and TouristTalk")}</h2>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-3 pr-4 font-semibold">{tx("Alternativa", "Alternative")}</th>
                  {!context && <th className="py-3 pr-4 font-semibold">O problema que ele enfrenta</th>}
                  <th className="py-3 font-semibold">{tx("Como o TouristTalk complementa", "How TouristTalk complements it")}</th>
                </tr>
              </thead>
              <tbody>
                {(context ? context.comparison.map((row) => ({ attempt: tx(row.alternative.pt, row.alternative.en), problem: "", solution: tx(row.difference.pt, row.difference.en) })) : COMPARISON).map((row) => (
                  <tr key={row.attempt} className="border-b border-border/60 align-top">
                    <td className="py-3 pr-4 font-medium">{row.attempt}</td>
                    {!context && <td className="py-3 pr-4 text-muted-foreground">{row.problem}</td>}
                    <td className="py-3 text-muted-foreground">{row.solution}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-12">
        <h2 className="text-2xl font-bold">{tx("Perguntas frequentes", "Frequently asked questions")}</h2>
        <dl className="mt-6 grid gap-4">
          {niche.faq.map((f) => (
            <div key={f.q} className="card-soft p-5">
              <dt className="font-bold">{f.q}</dt>
              <dd className="mt-2 text-sm text-muted-foreground">{f.a}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 grid max-w-xl gap-3 sm:grid-cols-2">
          <Link
            to="/auth"
            className="btn-base btn-primary w-full"
            onClick={() => track("qr_creation_start", { from: `niche:${niche.slug}` })}
          >
            {tx("Criar meu TouristTalk", "Create my TouristTalk")}
          </Link>
          <Link
            to="/for-travelers"
            className="btn-base btn-secondary w-full"
            onClick={() => track("segment_click", { to: "travelers", from: niche.slug })}
          >
            {tx("Sou viajante", "I am a traveler")}
          </Link>
        </div>
      </section>

      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-12">
          <h2 className="text-2xl font-bold">{tx("Seu negócio é diferente?", "Does your business work differently?")}</h2>
          <p className="mt-2 text-muted-foreground">
            {tx("Conheça outros contextos de atendimento local ou remoto:", "Explore other on-site or remote service contexts:")}
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((n) => (
              <li key={n.slug}>
                <Link
                  to={n.route}
                  onClick={() => track("segment_click", { segment: n.slug, from: niche.slug })}
                  className="card-soft flex h-full flex-col gap-1 p-4 transition-colors hover:border-primary"
                >
                  <span aria-hidden="true" className="text-2xl">{n.icon}</span>
                  <span className="font-bold">{tx(n.title, SEGMENT_LINK_LABELS[n.slug]?.title ?? n.title)}</span>
                  <span className="text-sm text-muted-foreground">{tx(n.cardTitle, SEGMENT_LINK_LABELS[n.slug]?.summary ?? n.cardTitle)}</span>
                  <span className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold text-primary">{tx(n.cardCta, SEGMENT_LINK_LABELS[n.slug]?.cta ?? n.cardCta)}<ArrowRight aria-hidden="true" className="size-4 shrink-0" /></span>
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/solucoes" className="mt-6 inline-flex text-sm font-medium underline">
            {tx("Ver todos os segmentos", "See all industries")}
          </Link>
        </div>
      </section>
    </>
  );
}
