import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getMyWorkspace } from "@/lib/account.functions";
import { getMyCreditActivity } from "@/lib/billing.functions";
import { modeLabel } from "@/lib/core/account/mode";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { OfflineCoverageCard } from "@/components/OfflineCoverageCard";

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

  const wallet = data.wallet;
  const minutes = wallet.remainingMinutes;
  const usedMinutes = Math.floor(wallet.usedSeconds / 60);
  const totalMinutes = Math.floor(wallet.totalSeconds / 60);
  const hasMerchant = Boolean(data.merchant);
  const isMerchant = data.mode.current === "merchant";
  const entitlementLabel =
    minutes <= 0
      ? "Sem minutos — recarregue para conversar"
      : data.entitlement.active
        ? "Ativo"
        : "Aguardando pacote";
  const fmt = (n: number) => n.toLocaleString("pt-BR");

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <section className="mb-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.12em] text-primary">
          {isMerchant ? "Painel do comerciante" : "Painel do turista"}
        </p>
        <h1 className="max-w-3xl text-4xl font-black tracking-tight text-foreground sm:text-6xl">Olá, {data.displayName}.</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Uma conta. Um saldo de minutos. O modo atual muda apenas o que você faz aqui.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl bg-primary p-6 text-primary-foreground md:col-span-2">
          <p className="text-sm font-semibold opacity-80">Meus minutos</p>
          <p className="mt-3 text-5xl font-black">{fmt(minutes)} <span className="text-xl font-semibold">min disponíveis</span></p>
          <p className="mt-2 text-sm opacity-80">{fmt(usedMinutes)} min utilizados · {fmt(totalMinutes)} min adquiridos</p>
          <Link to="/pricing" className="mt-6 inline-flex rounded-lg bg-primary-foreground px-4 py-2.5 text-sm font-bold text-primary">
            Recarregar minutos
          </Link>
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-sm font-semibold text-muted-foreground">Acesso à tradução</p>
          <p className="mt-3 text-2xl font-black text-foreground">{entitlementLabel}</p>
          <p className="mt-2 text-sm text-muted-foreground">Modo atual: {modeLabel(data.mode.current)}</p>
          {wallet.validUntil ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Válido até {new Date(wallet.validUntil).toLocaleDateString("pt-BR")}
            </p>
          ) : null}
        </div>
      </section>

      {isMerchant ? (
        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card to="/painel" icon="⌂" title="Meu estabelecimento" text="Dados do comércio, categoria e país de cobrança." />
          <Card to="/painel" icon="▤" title="Points e QR Codes" text="QR permanente de cada ponto de atendimento." />
          <Card to="/painel" icon="👥" title="Atendentes e equipe" text="Convites, papéis e disponibilidade da equipe." />
          <Card to="/atendimento" icon="☎" title="Central de atendimento" text="Chamadas recebidas pelos seus pontos." />
          <Card to="/demo" icon="◉" title="Testar conversa" text="Demonstração com dois dispositivos." />
          <Card to="/pricing" icon="▣" title="Pacotes de minutos" text="Adicione minutos quando precisar. O turista nunca paga." />
        </section>
      ) : (
        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card
            to="/demo"
            icon="◉"
            title="Testar demonstração"
            text="Demonstração de 2 min entre dois aparelhos; para conversar de verdade, escaneie o QR Code do comércio."
          />
          <Card to="/pricing" icon="▣" title="Recarga de minutos" text="Veja os pacotes e adicione minutos à sua conta." />
          <Card to="/app/interprete" icon="🎙" title="Intérprete de bolso" text="Um celular, duas pessoas: rua, padaria, táxi, metrô." />
          <Card to="/app/emergencia" icon="✚" title="Ficha de emergência SOS" text="Dados médicos e contato. Você liga e desliga quando quiser." />
          <Card
            to="/painel"
            icon={hasMerchant ? "⌂" : "＋"}
            title={hasMerchant ? "Administrar comércio" : "Criar meu estabelecimento"}
            text={hasMerchant ? "Troque para o modo comerciante no topo da tela." : "Vire comerciante e atenda turistas pelo QR do seu ponto."}
          />
        </section>
      )}

      {!isMerchant ? (
        <ErrorBoundary name="offline-coverage">
          <OfflineCoverageCard />
        </ErrorBoundary>
      ) : null}

      <CreditActivity />
    </main>
  );
}

function CreditActivity() {
  const { data } = useQuery({ queryKey: ["my-credit-activity"], queryFn: () => getMyCreditActivity() });
  const fmtDate = (s: string) => new Date(s).toLocaleDateString("pt-BR");
  const statusLabel: Record<string, string> = { PAID: "Pago", PENDING: "Aguardando", FAILED: "Falhou", CANCELLED: "Cancelado", EXPIRED: "Expirado" };
  return (
    <section className="mt-8 grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold text-foreground">Últimas compras</h2>
        {data?.purchases.length ? (
          <ul className="mt-3 space-y-2 text-sm">
            {data.purchases.map((o) => (
              <li key={o.id} className="flex justify-between gap-2 text-muted-foreground">
                <span>{fmtDate(o.created_at)} · {o.minutes} min</span>
                <span>{(o.amount_cents / 100).toLocaleString("pt-BR", { style: "currency", currency: o.currency || "BRL" })} · {statusLabel[o.status] ?? o.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nenhuma compra ainda.</p>
        )}
      </div>
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold text-foreground">Últimos consumos</h2>
        {data?.usage.length ? (
          <ul className="mt-3 space-y-2 text-sm">
            {data.usage.map((u) => (
              <li key={u.id} className="flex justify-between text-muted-foreground">
                <span>{fmtDate(u.created_at)}</span>
                <span>{Math.ceil(Math.abs(u.seconds))} s de tradução</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nenhuma tradução consumida ainda.</p>
        )}
      </div>
    </section>
  );
}

function Card({ to, icon, title, text }: { to: "/painel" | "/demo" | "/pricing" | "/atendimento" | "/app/emergencia" | "/app/interprete"; icon: string; title: string; text: string }) {
  return (
    <Link to={to} className="rounded-xl border border-border bg-card p-5 transition-colors hover:bg-muted">
      <span className="text-2xl">{icon}</span>
      <h2 className="mt-4 text-xl font-bold text-foreground">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </Link>
  );
}
