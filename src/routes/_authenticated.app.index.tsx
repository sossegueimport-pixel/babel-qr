import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getMyWorkspace } from "@/lib/account.functions";
import { modeLabel } from "@/lib/core/account/mode";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({
    meta: [
      { title: "Visão geral — TouristTalk" },
      {
        name: "description",
        content: "Veja seus minutos, o estado do plano e os próximos passos no TouristTalk.",
      },
      { property: "og:title", content: "Visão geral — TouristTalk" },
      {
        property: "og:description",
        content: "Saldo de minutos, acesso e atalhos do seu espaço TouristTalk.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppDashboard,
});

function AppDashboard() {
  const { data, isPending, error } = useQuery({
    queryKey: ["my-workspace"],
    queryFn: () => getMyWorkspace(),
  });

  if (isPending) return <main className="mx-auto max-w-6xl px-5 py-16 text-muted-foreground">Carregando seu espaço…</main>;
  if (error || !data) return <main className="mx-auto max-w-6xl px-5 py-16 text-destructive">Não foi possível carregar seu espaço.</main>;

  const minutes = data.wallet.remainingMinutes;
  const hasMerchant = Boolean(data.merchant);
  const entitlementLabel = data.entitlement.active ? "Ativo" : "Aguardando pacote";

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <section className="mb-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.12em] text-primary">Seu espaço</p>
        <h1 className="max-w-3xl text-4xl font-black tracking-tight text-foreground sm:text-6xl">Olá, {data.displayName}.</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">Uma conta. Um saldo. O mesmo motor de tradução quando você precisar.</p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl bg-primary p-6 text-primary-foreground md:col-span-2">
          <p className="text-sm font-semibold opacity-80">Saldo disponível</p>
          <p className="mt-3 text-5xl font-black">{minutes.toLocaleString("pt-BR")} <span className="text-xl font-semibold">min</span></p>
          <p className="mt-2 text-sm opacity-80">Créditos liberados pelo seu pacote</p>
          <Link to={hasMerchant ? "/painel" : "/pricing"} className="mt-6 inline-flex rounded-lg bg-primary-foreground px-4 py-2.5 text-sm font-bold text-primary">
            {hasMerchant ? "Abrir painel do comércio" : "Conhecer os pacotes"}
          </Link>
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-sm font-semibold text-muted-foreground">Acesso à tradução</p>
          <p className="mt-3 text-2xl font-black text-foreground">{entitlementLabel}</p>
          <p className="mt-2 text-sm text-muted-foreground">Modo: {modeLabel(data.mode.current)}</p>
        </div>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link to="/demo" className="rounded-xl border border-border bg-card p-5 transition-colors hover:bg-muted">
          <span className="text-2xl">◉</span>
          <h2 className="mt-4 text-xl font-bold text-foreground">Experimentar conversa</h2>
          <p className="mt-2 text-sm text-muted-foreground">Abra uma demonstração do motor de tradução em dois dispositivos.</p>
        </Link>
        <Link to="/painel" className="rounded-xl border border-border bg-card p-5 transition-colors hover:bg-muted">
          <span className="text-2xl">{hasMerchant ? "⌂" : "＋"}</span>
          <h2 className="mt-4 text-xl font-bold text-foreground">{hasMerchant ? "Administrar comércio" : "Criar comércio"}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{hasMerchant ? "Pontos de atendimento, QR Codes, equipe e chamadas." : "Configure seu primeiro ponto de tradução sem equipamento extra."}</p>
        </Link>
        <Link to="/pricing" className="rounded-xl border border-border bg-card p-5 transition-colors hover:bg-muted">
          <span className="text-2xl">▣</span>
          <h2 className="mt-4 text-xl font-bold text-foreground">Comprar pacote</h2>
          <p className="mt-2 text-sm text-muted-foreground">Adicione minutos quando precisar. O turista nunca paga.</p>
        </Link>
      </section>
    </main>
  );
}
