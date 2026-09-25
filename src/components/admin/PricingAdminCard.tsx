import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPricingAdmin, savePackageAdmin, updatePricingConfig } from "@/lib/admin.functions";

type Data = Awaited<ReturnType<typeof getPricingAdmin>>;
type Pkg = Data["packages"][number];

const brl = (cents: number | null | undefined) =>
  cents == null ? "—" : (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });
const input = "w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm";

export function PricingAdminCard({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["admin-pricing"], queryFn: () => getPricingAdmin(), enabled });
  const [cfg, setCfg] = useState({ cost: "", target: "", min: "" });
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    const c = data.config;
    setCfg({
      cost: c.estimatedEffectiveCostPerMinuteCents == null ? "" : String(c.estimatedEffectiveCostPerMinuteCents / 100),
      target: String(c.targetMarginPercent),
      min: String(c.minimumMarginPercent),
    });
  }, [data]);

  const saveCfg = useMutation({
    mutationFn: () =>
      updatePricingConfig({
        data: {
          currency: "BRL",
          estimated_effective_cost_per_minute_cents: cfg.cost.trim() ? Number(cfg.cost.replace(",", ".")) * 100 : null,
          platform_target_margin_percent: Number(cfg.target),
          minimum_margin_percent: Number(cfg.min),
        },
      }),
    onSuccess: () => {
      setMsg("Custo e margens salvos.");
      qc.invalidateQueries({ queryKey: ["admin-pricing"] });
    },
    onError: (e: Error) => setMsg(e.message),
  });

  if (!enabled) return null;
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar os pacotes.</p>;
  if (!data) return <p className="text-sm text-muted-foreground">Carregando pacotes…</p>;

  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <h2 className="text-xl font-bold text-foreground">Pacotes de minutos e margem</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Preços comerciais editáveis. O custo por minuto é o custo real observado que você informar — não é um valor garantido da Azure.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <label className="text-sm">Custo efetivo por minuto (R$)
          <input className={input} inputMode="decimal" placeholder="não informado" value={cfg.cost} onChange={(e) => setCfg({ ...cfg, cost: e.target.value })} />
        </label>
        <label className="text-sm">Margem alvo (%)
          <input className={input} inputMode="numeric" value={cfg.target} onChange={(e) => setCfg({ ...cfg, target: e.target.value })} />
        </label>
        <label className="text-sm">Margem mínima (%)
          <input className={input} inputMode="numeric" value={cfg.min} onChange={(e) => setCfg({ ...cfg, min: e.target.value })} />
        </label>
        <button className="self-end rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground" onClick={() => saveCfg.mutate()} disabled={saveCfg.isPending}>
          Salvar custo e margens
        </button>
      </div>
      {msg ? <p className="mt-2 text-sm text-muted-foreground">{msg}</p> : null}

      <div className="mt-6 space-y-3">
        {data.packages.map((p) => (
          <PackageRow key={p.id} pkg={p} />
        ))}
        <PackageRow pkg={null} />
      </div>
    </section>
  );
}

function PackageRow({ pkg }: { pkg: Pkg | null }) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    code: "",
    name: pkg?.name ?? "",
    minutes: String(pkg?.minutes ?? ""),
    price: pkg ? String(pkg.amountCents / 100) : "",
    active: pkg?.active ?? false,
    featured: pkg?.featured ?? false,
    sortOrder: String(pkg?.sortOrder ?? 50),
    override: false,
    reason: "",
  });
  const [msg, setMsg] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: () =>
      savePackageAdmin({
        data: {
          id: pkg?.id ?? null,
          code: f.code,
          name: f.name,
          minutes: Number(f.minutes),
          amountCents: Math.round(Number(f.price.replace(",", ".")) * 100),
          active: f.active,
          featured: f.featured,
          sortOrder: Number(f.sortOrder),
          override: f.override,
          overrideReason: f.reason,
        },
      }),
    onSuccess: () => {
      setMsg("Salvo.");
      qc.invalidateQueries({ queryKey: ["admin-pricing"] });
    },
    onError: (e: Error) => setMsg(e.message),
  });
  const e = pkg?.economics;

  return (
    <div className="rounded-lg border border-border p-4">
      <p className="mb-2 text-sm font-semibold text-foreground">{pkg ? `${pkg.name} · ${pkg.code}` : "Novo pacote"}</p>
      <div className="grid gap-2 sm:grid-cols-6">
        {!pkg ? (
          <input className={input} placeholder="código (ex.: pkg_2000)" value={f.code} onChange={(x) => setF({ ...f, code: x.target.value })} />
        ) : null}
        <input className={input} placeholder="Nome" value={f.name} onChange={(x) => setF({ ...f, name: x.target.value })} />
        <input className={input} placeholder="Minutos" inputMode="numeric" value={f.minutes} onChange={(x) => setF({ ...f, minutes: x.target.value })} />
        <input className={input} placeholder="Preço R$" inputMode="decimal" value={f.price} onChange={(x) => setF({ ...f, price: x.target.value })} />
        <input className={input} placeholder="Ordem" inputMode="numeric" value={f.sortOrder} onChange={(x) => setF({ ...f, sortOrder: x.target.value })} />
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-1"><input type="checkbox" checked={f.active} onChange={(x) => setF({ ...f, active: x.target.checked })} /> Ativo</label>
          <label className="flex items-center gap-1"><input type="checkbox" checked={f.featured} onChange={(x) => setF({ ...f, featured: x.target.checked })} /> Destaque</label>
        </div>
      </div>
      {e ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Receita {brl(e.revenueCents)} · {e.minutes} min · {brl(e.pricePerMinuteCents)}/min · custo {brl(e.estimatedCostCents)} · lucro bruto {brl(e.estimatedGrossProfitCents)} · margem {e.marginPercent == null ? "—" : `${e.marginPercent}%`}
          {e.belowMinimumMargin && e.marginPercent != null ? <span className="ml-1 font-semibold text-destructive">abaixo da margem mínima</span> : null}
        </p>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-1"><input type="checkbox" checked={f.override} onChange={(x) => setF({ ...f, override: x.target.checked })} /> Publicar abaixo da margem (override)</label>
        {f.override ? <input className={`${input} max-w-sm`} placeholder="Motivo (fica registrado)" value={f.reason} onChange={(x) => setF({ ...f, reason: x.target.value })} /> : null}
        <button className="rounded-md bg-primary px-3 py-1.5 font-semibold text-primary-foreground" onClick={() => save.mutate()} disabled={save.isPending}>
          {pkg ? "Salvar" : "Criar"}
        </button>
        {msg ? <span className="text-muted-foreground">{msg}</span> : null}
      </div>
    </div>
  );
}
