import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminOverview, endAllSessions, isAdmin } from "@/lib/admin.functions";
import { getAzureHealth } from "@/lib/azure.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Administração — Falaí" },
      { name: "description", content: "Visão geral de estabelecimentos, sessões, minutos e saúde do serviço de voz." },
      { property: "og:title", content: "Administração — Falaí" },
      { property: "og:description", content: "Painel administrativo da plataforma de tradução." },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const qc = useQueryClient();
  const { data: role, isLoading: roleLoading } = useQuery({
    queryKey: ["is-admin"],
    queryFn: () => isAdmin(),
  });

  const allowed = Boolean(role?.admin);

  const { data: overview } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => getAdminOverview(),
    enabled: allowed,
    refetchInterval: 30000,
  });

  const { data: health } = useQuery({
    queryKey: ["azure-health"],
    queryFn: () => getAzureHealth(),
    enabled: allowed,
  });

  const endAll = useMutation({
    mutationFn: () => endAllSessions(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  if (roleLoading) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Verificando acesso…</p>
      </main>
    );
  }

  if (!allowed) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
        <div className="card-soft max-w-sm p-6 text-center">
          <h1 className="text-2xl font-bold">Acesso restrito</h1>
          <p className="mt-2 text-muted-foreground">Sua conta não tem permissão de administrador.</p>
          <Link to="/painel" className="btn-base btn-secondary mt-5 w-full">
            Ir para o painel
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-3xl px-5 py-10">
        <Link to="/" className="text-sm font-semibold text-primary">
          ← Início
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold">Administração</h1>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            ["Estabelecimentos", overview?.merchants ?? 0],
            ["Sessões totais", overview?.sessions ?? 0],
            ["Sessões ativas", overview?.activeSessions ?? 0],
            ["Minutos totais", overview?.totalMinutes ?? 0],
            ["Erros", overview?.errors ?? 0],
            ["Custo estimado (US$)", overview?.estimatedCostUsd ?? 0],
          ].map(([label, value]) => (
            <div key={String(label)} className="card-soft p-4 text-center">
              <p className="font-display text-3xl font-extrabold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        <div className="card-soft mt-5 p-5">
          <h2 className="text-lg font-bold">Receita e margem</h2>
          <ul className="mt-3 grid gap-1 text-sm">
            {Object.entries(overview?.revenueByCurrency ?? {}).length ? (
              Object.entries(overview?.revenueByCurrency ?? {}).map(([currency, cents]) => (
                <li key={currency} className="flex justify-between">
                  <span className="text-muted-foreground">Receita confirmada ({currency})</span>
                  <span className="font-semibold">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100)}
                  </span>
                </li>
              ))
            ) : (
              <li className="text-muted-foreground">Nenhum pagamento confirmado ainda.</li>
            )}
            <li className="flex justify-between">
              <span className="text-muted-foreground">Taxas estimadas (US$)</span>
              <span className="font-semibold">{overview?.estimatedFeesUsd ?? 0}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-muted-foreground">Custo de voz estimado (US$)</span>
              <span className="font-semibold">{overview?.estimatedCostUsd ?? 0}</span>
            </li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Provedores: Efí {overview?.providers.efi ? "✓ configurado" : "⚠ não configurado"} · Stripe{" "}
            {overview?.providers.stripe ? "✓ configurado" : "⚠ não configurado"}
          </p>
        </div>

        <div className="card-soft mt-5 p-5">
          <h2 className="text-lg font-bold">Estabelecimentos por país</h2>
          <ul className="mt-3 grid gap-1 text-sm">
            {Object.entries(overview?.merchantsByCountry ?? {}).map(([code, total]) => (
              <li key={code} className="flex justify-between">
                <span className="text-muted-foreground">{code}</span>
                <span className="font-semibold">{total}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-soft mt-5 p-5">
          <h2 className="text-lg font-bold">Auditoria recente</h2>
          <ul className="mt-3 grid gap-1 text-sm text-muted-foreground">
            {(overview?.auditLog ?? []).map((a) => (
              <li key={a.id}>
                {new Date(a.created_at).toLocaleString("pt-BR")} · {a.action}
              </li>
            ))}
          </ul>
        </div>

        <div className="card-soft mt-5 p-5">
          <h2 className="text-lg font-bold">Azure Speech</h2>
          <dl className="mt-3 grid gap-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Configured</dt>
              <dd className="font-semibold">{health?.configured ? "YES" : "NO"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Region</dt>
              <dd className="font-semibold">{health?.regionMasked ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Endpoint</dt>
              <dd className="font-semibold">{health?.endpointMasked ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">API</dt>
              <dd className="font-semibold">{health?.api ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Connection</dt>
              <dd className="font-semibold">
                {health?.connection === "ok" ? "✓ OK" : health?.connection === "fail" ? "⚠ Falha" : "—"}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            A chave nunca é exibida nem enviada ao navegador.
          </p>
        </div>

        <DemoSettingsCard enabled={allowed} />



        <button
          type="button"
          onClick={() => endAll.mutate()}
          disabled={endAll.isPending}
          className="btn-base btn-danger mt-5 w-full"
        >
          ENCERRAR TODAS AS SESSÕES
        </button>
        {endAll.isSuccess ? (
          <p className="mt-2 text-sm text-muted-foreground">
            {endAll.data.ended} sessão(ões) encerrada(s).
          </p>
        ) : null}
      </div>
    </main>
  );
}
