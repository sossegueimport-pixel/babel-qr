import { CATEGORY_POSITIONING } from "@/lib/niches";
import { useI18n } from "@/lib/i18n";

/**
 * Bloco genérico de reposicionamento por categoria: respeita os tradutores
 * convencionais e diferencia o TouristTalk como infraestrutura de atendimento.
 * Usado na Home e nas páginas de segmento (anti-hidra: uma única fonte).
 */
export function CategoryPositioning() {
  const { tx } = useI18n();
  const c = CATEGORY_POSITIONING;
  return (
    <section className="border-y border-border/60 bg-muted/30">
      <div className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">{tx(c.heading, c.headingEn)}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">{tx(c.intro, c.introEn)}</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {c.pillars.map((p) => (
            <li key={p.title} className="card-soft p-5">
              <p aria-hidden="true" className="text-2xl">{p.icon}</p>
              <h3 className="mt-3 font-bold">{tx(p.title, p.titleEn)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{tx(p.body, p.bodyEn)}</p>
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-8 max-w-2xl text-center text-sm font-medium text-foreground">
          {tx(c.closing, c.closingEn)}
        </p>
      </div>
    </section>
  );
}
