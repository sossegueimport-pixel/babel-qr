import { CATEGORY_POSITIONING } from "@/lib/niches";
import { useI18n } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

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
        <h3 className="mt-14 text-center text-xl font-bold sm:text-2xl">
          {tx("Do autônomo ao grande complexo hoteleiro", "From solo vendors to large resorts")}
        </h3>
        <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-muted-foreground">
          {tx(
            "Na praia, o garçom não pode largar a bandeja para abrir um app. Com o QR no crachá, o cliente escaneia com o próprio celular e é atendido na hora, pelo mesmo atendente.",
            "On the beach, a waiter can't drop the tray to open an app. With the QR on a badge, guests scan with their own phone and get served right away by that same person.",
          )}
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {([
            ["🏖️", "Quiosque e barraca de praia", "Beach kiosks", "QR no crachá do garçom", "QR on the waiter's badge", "/quiosques", "Atender na praia", "Serve beach visitors"],
            ["🚕", "Táxi, transfer e van", "Taxis & transfers", "Adesivo no encosto do banco", "Sticker on the seat back", "/transporte", "Atender passageiros", "Serve passengers"],
            ["⛵", "Barco, guia e passeio", "Boats, guides & tours", "Crachá ou cordão no peito", "Badge or lanyard", "/receptivos", "Atender em passeios", "Serve tour guests"],
            ["🌭", "Food truck, artesanato e ambulante", "Food trucks & street stalls", "Display no balcão", "Counter display", "/lojas", "Atender no comércio", "Serve retail customers"],
          ] as const).map(([icon, t, tEn, f, fEn, to, cta, ctaEn]) => (
            <li key={t}>
              <Link to={to} className="card-soft flex h-full flex-col p-4 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring">
              <p aria-hidden="true" className="text-2xl">{icon}</p>
              <p className="mt-2 font-semibold">{tx(t, tEn)}</p>
              <p className="text-xs text-muted-foreground">{tx(f, fEn)}</p>
              <span className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold text-primary">{tx(cta, ctaEn)}<ArrowRight aria-hidden="true" className="size-4 shrink-0" /></span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-6 max-w-2xl text-center text-sm font-semibold text-primary">
          {tx(
            "Sem aparelho novo, sem mensalidade, começa grátis. Paga só os minutos que usar — até restaurantes, hotéis e resorts.",
            "No new device, no monthly fee, start free. Pay only for minutes you use — up to restaurants, hotels and resorts.",
          )}
        </p>
      </div>
    </section>
  );
}
