import { Link } from "@tanstack/react-router";
import { COMPARISON, NICHES, type Niche } from "@/lib/niches";
import { track } from "@/lib/analytics";
import { CategoryPositioning } from "@/components/site/CategoryPositioning";

export function NichePageView({ niche }: { niche: Niche }) {
  const related = NICHES.filter((n) => n.slug !== niche.slug).slice(0, 4);
  return (
    <>
      <section className="surface-gradient border-b border-border/60">
        <div className="mx-auto max-w-4xl px-5 py-14">
          <p className="font-display text-sm font-bold uppercase tracking-widest text-primary">
            {niche.title}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{niche.h1}</h1>
          <p className="mt-4 text-lg text-muted-foreground">{niche.metaDescription}</p>
          <div className="mt-8 grid max-w-md gap-3 sm:grid-cols-2">
            <Link to="/auth" className="btn-base btn-primary w-full">
              {niche.cta}
            </Link>
            <Link to="/demo" className="btn-base btn-secondary w-full">
              Testar a demonstração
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
          Cadastro grátis. O estabelecimento compra pacotes de minutos pré-pagos, sem mensalidade
          nem renovação automática. O turista nunca paga e não precisa instalar nenhum aplicativo.{" "}
          <Link to="/pricing" className="underline">
            Ver preços
          </Link>
          .
        </p>
      </section>

      <CategoryPositioning />

      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-12">
          <h2 className="text-2xl font-bold">Alternativas x TouristTalk</h2>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-3 pr-4 font-semibold">O que o comerciante tenta fazer</th>
                  <th className="py-3 pr-4 font-semibold">O problema que ele enfrenta</th>
                  <th className="py-3 font-semibold">Como o TouristTalk resolve</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.attempt} className="border-b border-border/60 align-top">
                    <td className="py-3 pr-4 font-medium">{row.attempt}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{row.problem}</td>
                    <td className="py-3 text-muted-foreground">{row.solution}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-12">
        <h2 className="text-2xl font-bold">Perguntas frequentes</h2>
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
            Criar meu TouristTalk
          </Link>
          <Link
            to="/for-travelers"
            className="btn-base btn-secondary w-full"
            onClick={() => track("segment_click", { to: "travelers", from: niche.slug })}
          >
            Sou viajante
          </Link>
        </div>
      </section>

      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-5 py-12">
          <h2 className="text-2xl font-bold">Seu negócio é diferente?</h2>
          <p className="mt-2 text-muted-foreground">
            O TouristTalk funciona em qualquer atendimento presencial. Veja outros segmentos:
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
                  <span className="font-bold">{n.title}</span>
                  <span className="text-sm text-muted-foreground">{n.cardTitle}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/solucoes" className="mt-6 inline-flex text-sm font-medium underline">
            Ver todos os segmentos
          </Link>
        </div>
      </section>
    </>
  );
}
