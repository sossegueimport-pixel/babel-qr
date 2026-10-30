import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getActivityMetrics } from "@/lib/admin.functions";

const LABELS = { demo_start: "Testes (demo)", qr_session: "Atendimentos QR", pocket_turn: "Falas no intérprete", listing_click: "Cliques na vitrine" } as const;
const CLICK_LABELS: Record<string, string> = { whatsapp: "WhatsApp", call: "Ligar", map: "Como chegar", website: "Site", instagram: "Instagram" };

function countryName(code: string) {
  if (code === "XX") return "Desconhecido";
  try {
    return new Intl.DisplayNames(["pt-BR"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Monitoramento diário (somente admin). Dados anônimos: país, idiomas e tipo. */
export function ActivityMetricsCard() {
  const [days, setDays] = useState(7);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-activity", days],
    queryFn: () => getActivityMetrics({ data: { days } }),
    refetchInterval: 60000,
  });

  const totals = (data?.daily ?? []).reduce(
    (a, d) => ({ demo_start: a.demo_start + d.demo_start, qr_session: a.qr_session + d.qr_session, pocket_turn: a.pocket_turn + d.pocket_turn, listing_click: a.listing_click + d.listing_click }),
    { demo_start: 0, qr_session: 0, pocket_turn: 0, listing_click: 0 },
  );
  const max = Math.max(1, ...(data?.daily ?? []).map((d) => d.demo_start + d.qr_session + d.pocket_turn));

  return (
    <div className="card-soft mt-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Monitoramento de uso</h2>
        <div className="flex gap-1">
          {[7, 30, 90].map((d) => (
            <button key={d} type="button" onClick={() => setDays(d)} className={`btn-base px-3 py-1 text-xs ${days === d ? "btn-primary" : "btn-secondary"}`}>
              {d} dias
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Contagem a partir de hoje. Só país e idiomas — nenhum IP ou conversa é guardado.</p>

      {isLoading && <p className="mt-4 text-sm text-muted-foreground">Carregando…</p>}
      {isError && <p className="mt-4 text-sm text-destructive">Não foi possível carregar as métricas.</p>}

      {data && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((k) => (
              <div key={k} className="rounded-lg border p-3 text-center">
                <p className="text-2xl font-extrabold">{totals[k]}</p>
                <p className="text-xs text-muted-foreground">{LABELS[k]}</p>
              </div>
            ))}
          </div>

          <h3 className="mt-5 text-sm font-semibold">Conversas por dia</h3>
          <ul className="mt-2 grid gap-1 text-xs">
            {data.daily.slice(-14).map((d) => {
              const total = d.demo_start + d.qr_session + d.pocket_turn;
              return (
                <li key={d.date} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 text-muted-foreground">{d.date.slice(5).split("-").reverse().join("/")}</span>
                  <span className="h-3 rounded bg-primary" style={{ width: `${(total / max) * 70}%`, minWidth: total ? 4 : 0 }} />
                  <span>{total} <span className="text-muted-foreground">(demo {d.demo_start} · QR {d.qr_session} · bolso {d.pocket_turn})</span></span>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Países de origem</h3>
              <ul className="mt-2 grid gap-1 text-sm">
                {data.countries.length ? data.countries.map((c) => (
                  <li key={c.country} className="flex justify-between"><span>{countryName(c.country)}</span><b>{c.count}</b></li>
                )) : <li className="text-muted-foreground">Sem dados ainda.</li>}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Idiomas mais usados</h3>
              <ul className="mt-2 grid gap-1 text-sm">
                {data.pairs.length ? data.pairs.map((p) => (
                  <li key={p.pair} className="flex justify-between"><span>{p.pair}</span><b>{p.count}</b></li>
                )) : <li className="text-muted-foreground">Sem dados ainda.</li>}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Cliques na vitrine</h3>
              <ul className="mt-2 grid gap-1 text-sm">
                {data.clicks.length ? data.clicks.map((c) => (
                  <li key={c.action} className="flex justify-between"><span>{CLICK_LABELS[c.action] ?? c.action}</span><b>{c.count}</b></li>
                )) : <li className="text-muted-foreground">Sem cliques ainda.</li>}
              </ul>
            </div>
            <div className="sm:col-span-2">
              <h3 className="text-sm font-semibold">Visitas de robôs de IA e buscadores</h3>
              <p className="text-xs text-muted-foreground">Total no período · últimas 24h. Só o nome do robô é guardado.</p>
              <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2 sm:gap-x-6">
                {data.bots.length ? data.bots.map((b) => (
                  <li key={b.bot} className="flex justify-between"><span>{b.bot}</span><b>{b.count} <span className="font-normal text-muted-foreground">· {b.last24h}</span></b></li>
                )) : <li className="text-muted-foreground">Nenhuma visita registrada ainda.</li>}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Saúde da vitrine</h3>
              <ul className="mt-2 grid gap-1 text-sm">
                <li className="flex justify-between"><span>Fichas publicadas</span><b>{data.listings.published}</b></li>
                <li className="flex justify-between"><span>Em alerta de recarga (≤ 50 min)</span><b>{data.listings.alert}</b></li>
                <li className="flex justify-between"><span>Fora da vitrine (≤ 10 min)</span><b>{data.listings.hidden}</b></li>
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
