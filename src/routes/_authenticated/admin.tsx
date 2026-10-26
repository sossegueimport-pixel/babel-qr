import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAdminOverview,
  endAllSessions,
  isAdmin,
  getDemoSettings,
  updateDemoSettings,
  getEfiSettings,
  getStripeSettings,
  updateEfiSettings,

  getFeatureFlagsAdmin,
  updateFeatureFlagAdmin,
} from "@/lib/admin.functions";
import { getAzureHealth } from "@/lib/azure.functions";
import { PricingAdminCard } from "@/components/admin/PricingAdminCard";
import { ActivityMetricsCard } from "@/components/admin/ActivityMetricsCard";
import { ErrorBoundary } from "@/components/ErrorBoundary";

type DemoLimits = Awaited<ReturnType<typeof getDemoSettings>>;

const DEMO_FIELDS: Array<{ key: keyof Omit<DemoLimits, "enabled">; label: string }> = [
  { key: "maxSessionMinutes", label: "Minutos por sessão" },
  { key: "maxSessionsPerDevice", label: "Sessões por dispositivo" },
  { key: "maxSessionsPerIp", label: "Sessões por IP (24h)" },
  { key: "maxMinutesPerDay", label: "Minutos por dia (por IP)" },
  { key: "maxConcurrentSessions", label: "Sessões simultâneas" },
];

type EfiForm = {
  environment: string;
  pixKey: string;
  webhookHmacSecret: string;
  appUrl: string;
  enforceIpAllowlist: boolean;
};

const EMPTY_EFI: EfiForm = {
  environment: "homologation",
  pixKey: "",
  webhookHmacSecret: "",
  appUrl: "",
  enforceIpAllowlist: false,
};

function StatusLine({ label, value }: { label: string; value: string }) {
  const ok = value === "CONFIGURED";
  return (
    <p className="flex justify-between gap-2 font-mono text-xs">
      <span>{label}</span>
      <span className={ok ? "text-primary" : "text-muted-foreground"}>{value}</span>
    </p>
  );
}

function EfiSettingsCard({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const { data: status } = useQuery({
    queryKey: ["efi-settings"],
    queryFn: () => getEfiSettings(),
    enabled,
  });
  const [form, setForm] = useState<EfiForm>(EMPTY_EFI);

  useEffect(() => {
    if (!status) return;
    setForm((f) => ({
      ...f,
      environment: status.environment,
      appUrl: f.appUrl || status.appUrl,
      enforceIpAllowlist: status.enforceIpAllowlist,
    }));
  }, [status]);

  const save = useMutation({
    mutationFn: (values: EfiForm) => updateEfiSettings({ data: values }),
    onSuccess: () => {
      setForm((f) => ({ ...f, webhookHmacSecret: "" }));
      qc.invalidateQueries({ queryKey: ["efi-settings"] });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  const field = (
    key: "pixKey" | "webhookHmacSecret" | "appUrl",
    label: string,
    hint: string,
    type: "text" | "password" = "text",
  ) => (
    <label className="grid gap-1 text-sm">
      <span className="font-semibold">{label}</span>
      <input
        type={type}
        autoComplete="off"
        value={form[key]}
        placeholder={hint}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="rounded-lg border border-border bg-background px-3 py-2"
      />
    </label>
  );

  const g = status?.gateway;

  return (
    <div className="card-soft mt-5 p-5">
      <h2 className="text-lg font-bold">Pix Efí — configuração</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Credenciais e certificado da Efí ficam somente no gateway seguro e nunca aparecem aqui.
        Este cartão guarda apenas a configuração comercial.
      </p>

      <div className="mt-4 grid gap-1 rounded-lg bg-muted/40 p-3">
        <StatusLine label="GATEWAY" value={status?.gatewayConfigured ? (g?.reachable ? "CONFIGURED" : "UNREACHABLE") : "NOT CONFIGURED"} />
        <StatusLine label="EFI_SANDBOX" value={g?.sandbox ?? "UNKNOWN"} />
        <StatusLine label="CERTIFICATE" value={g?.certificate ?? "UNKNOWN"} />
        <StatusLine label="EFI_PRODUCTION" value={g?.production ?? "UNKNOWN"} />
        {status && !status.environmentMatches ? (
          <p className="text-xs text-destructive">
            Ambiente do gateway diferente do ambiente do app — cobranças bloqueadas.
          </p>
        ) : null}
      </div>

      <label className="mt-4 grid gap-1 text-sm">
        <span className="font-semibold">Ambiente</span>
        <select
          value={form.environment}
          onChange={(e) => setForm({ ...form, environment: e.target.value })}
          className="rounded-lg border border-border bg-background px-3 py-2"
        >
          <option value="homologation">Homologação</option>
          <option value="production">Produção</option>
        </select>
      </label>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {field("pixKey", "Chave Pix", status?.pixKey ?? "não configurada")}
        {field(
          "webhookHmacSecret",
          "HMAC do aviso de pagamento",
          status?.hasWebhookHmacSecret ? "configurado" : "mínimo 16 caracteres",
          "password",
        )}
        {field("appUrl", "URL pública da aplicação", "https://touristtalk.com.br")}
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={form.enforceIpAllowlist}
          onChange={(e) => setForm({ ...form, enforceIpAllowlist: e.target.checked })}
        />
        Exigir IP oficial da Efí nas notificações
      </label>

      <div className="mt-4 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
        <p className="font-semibold text-foreground">URL de notificação</p>
        <p className="mt-1 break-all">{status?.webhookUrl ?? "—"}</p>
        <p className="mt-1">{status?.ready ? "pronto para cobrar" : "incompleto"}</p>
      </div>

      <button
        type="button"
        onClick={() => save.mutate(form)}
        disabled={save.isPending}
        className="btn-base btn-primary mt-4 w-full"
      >
        SALVAR CONFIGURAÇÃO
      </button>
      {save.isError ? (
        <p className="mt-2 text-sm text-destructive">{(save.error as Error).message}</p>
      ) : null}
      {save.isSuccess ? (
        <p className="mt-2 text-sm text-muted-foreground">Configuração atualizada.</p>
      ) : null}
    </div>
  );
}

function StripeSettingsCard({ enabled }: { enabled: boolean }) {
  const { data: stripe } = useQuery({
    queryKey: ["stripe-settings"],
    queryFn: () => getStripeSettings(),
    enabled,
  });

  return (
    <div className="card-soft mt-5 p-5">
      <h2 className="text-lg font-bold">Stripe — configuração</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Chave e segredos ficam somente no servidor: o painel mostra apenas o status. Os métodos
        exibidos no checkout vêm da configuração da sua conta Stripe.
      </p>

      <div className="mt-4 grid gap-1 rounded-lg bg-muted/40 p-3">
        <StatusLine label="API_KEY" value={stripe?.apiKey ?? "—"} />
        <StatusLine label="WEBHOOK_SECRET" value={stripe?.webhook ?? "—"} />
        <StatusLine label="PAYMENT_METHODS" value={stripe?.paymentMethods ?? "—"} />
        <StatusLine
          label="AMBIENTE"
          value={stripe?.environment === "production" ? "PRODUÇÃO" : "TESTES"}
        />
      </div>

      <div className="mt-4 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
        <p className="font-semibold text-foreground">Configuração de métodos</p>
        <p className="mt-1 break-all">{stripe?.paymentMethodConfigurationId ?? "—"}</p>
        <p className="mt-3 font-semibold text-foreground">URL de notificação</p>
        <p className="mt-1 break-all">{stripe?.webhookUrl ?? "—"}</p>
        <p className="mt-3 font-semibold text-foreground">Eventos monitorados</p>
        {(stripe?.events ?? []).map((e) => (
          <p key={e} className="mt-1 break-all">
            {e}
          </p>
        ))}
        <p className="mt-3">
          {stripe?.ready
            ? "Pronto para receber pagamentos."
            : "Compra fechada: falta liberar as chaves de pagamento abaixo."}
        </p>
      </div>

      {stripe?.environment === "production" && !stripe?.realPaymentsEnabled ? (
        <p className="mt-3 text-xs text-destructive">
          Chave de produção detectada. Cobranças reais só abrem com a chave “Cobrança real”
          ativada.
        </p>
      ) : null}
    </div>
  );
}



function DemoSettingsCard({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["demo-settings"],
    queryFn: () => getDemoSettings(),
    enabled,
  });
  const [form, setForm] = useState<DemoLimits | null>(null);
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const save = useMutation({
    mutationFn: (values: DemoLimits) => updateDemoSettings({ data: values }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["demo-settings"] }),
  });

  if (!form) return null;

  return (
    <div className="card-soft mt-5 p-5">
      <h2 className="text-lg font-bold">Orçamento da demonstração</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Limites validados no servidor. A demo pública nunca é acesso ilimitado ao Azure.
      </p>

      <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={form.enabled}
          onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
        />
        Demonstração pública ativa
      </label>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {DEMO_FIELDS.map((f) => (
          <label key={f.key} className="grid gap-1 text-sm">
            <span className="text-muted-foreground">{f.label}</span>
            <input
              type="number"
              min={1}
              value={form[f.key]}
              onChange={(e) => setForm({ ...form, [f.key]: Number(e.target.value) })}
              className="rounded-md border border-border bg-background px-3 py-2"
            />
          </label>
        ))}
      </div>

      <button
        type="button"
        onClick={() => save.mutate(form)}
        disabled={save.isPending}
        className="btn-base btn-primary mt-4 w-full"
      >
        {save.isPending ? "SALVANDO..." : "SALVAR LIMITES DA DEMO"}
      </button>
      {save.isError && (
        <p className="mt-2 text-sm text-destructive">
          {save.error instanceof Error ? save.error.message : "Não foi possível salvar."}
        </p>
      )}
      {save.isSuccess && <p className="mt-2 text-sm text-muted-foreground">Limites atualizados.</p>}
    </div>
  );
}

const FLAG_LABELS: Record<string, { label: string; description: string }> = {
  TRANSLATION_ENABLED: {
    label: "Tradução (global)",
    description:
      "Esta flag controla a disponibilidade global da tradução e permanece subordinada às regras de autenticação, ownership, capability, entitlement, crédito e rate limit.",
  },
  DEMO_ENABLED: {
    label: "Demonstração pública",
    description:
      "Libera as salas de demonstração. Nunca contorna a trava global: com a tradução desligada, a demo continua indisponível.",
  },
  OFFLINE_ENABLED: {
    label: "Contingência offline",
    description: "Disponibilidade do modo offline assinado. Não concede acesso individual.",
  },
  AUTO_MARGIN_ENABLED: {
    label: "Recálculo automático de preço",
    description:
      "Desligada no MVP. Mesmo ligada, publicar preço novo continua exigindo confirmação explícita do administrador e fica registrado no Audit Log.",
  },
  PAYMENTS_ENABLED: {
    label: "Compra de minutos (vitrine)",
    description:
      "Libera o botão de compra dos pacotes de minutos para os clientes. Sozinha, só permite cobrança no ambiente de testes.",
  },
  REAL_PAYMENTS_ENABLED: {
    label: "Cobrança real (dinheiro de verdade)",
    description:
      "Autoriza cobrança em produção. Exige chave de produção da Stripe e webhook de produção configurados.",
  },
  REFERRALS_ENABLED: {
    label: "Indicações",
    description: "Libera o programa de indicações. Bônus continuam sujeitos às regras objetivas.",
  },
  JEV_REFERRAL_RISK_ENABLED: {
    label: "Sinal de risco do Jev (indicações)",
    description:
      "Sinal auxiliar apenas. Nunca decide bônus, saldo ou bloqueio: no máximo encaminha o caso para revisão.",
  },
};



function FeatureFlagsCard({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["feature-flags"],
    queryFn: () => getFeatureFlagsAdmin(),
    enabled,
  });

  const toggle = useMutation({
    mutationFn: (input: { flag: string; value: boolean }) =>
      updateFeatureFlagAdmin({ data: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["feature-flags"] }),
  });

  const flags = data?.flags;
  const available = data?.available ?? [];

  return (
    <div className="card-soft mt-5 p-5">
      <h2 className="text-lg font-bold">Feature flags</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        O painel apenas altera configuração. Ele nunca substitui a cadeia Autenticação → Ownership →
        Capability → Entitlement → Feature Flag → Crédito → Rate limit.
      </p>

      <ul className="mt-4 grid gap-3">
        {available.map((flag) => {
          const active = Boolean(flags?.[flag]);
          const meta = FLAG_LABELS[flag];
          return (
            <li key={flag} className="rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{meta?.label ?? flag}</p>
                  <p className="text-xs text-muted-foreground">{flag}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold">
                    {active ? "🟢 ATIVADA" : "🔴 DESATIVADA"}
                  </span>
                  <button
                    type="button"
                    disabled={toggle.isPending || !flags}
                    onClick={() => toggle.mutate({ flag, value: !active })}
                    className={active ? "btn-base btn-danger" : "btn-base btn-primary"}
                  >
                    {active ? "DESATIVAR" : "ATIVAR"}
                  </button>
                </div>
              </div>
              {meta?.description ? (
                <p className="mt-2 text-xs text-muted-foreground">{meta.description}</p>
              ) : null}
            </li>
          );
        })}
      </ul>

      {toggle.isError ? (
        <p className="mt-3 text-sm text-destructive">
          {toggle.error instanceof Error ? toggle.error.message : "Não foi possível alterar."}
        </p>
      ) : null}
    </div>
  );
}

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Administração — TouristTalk" },
      {
        name: "description",
        content: "Visão geral de estabelecimentos, sessões, minutos e saúde do serviço de voz.",
      },
      { property: "og:title", content: "Administração — TouristTalk" },
      { property: "og:description", content: "Painel administrativo da plataforma de tradução." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
          <p className="mt-2 text-muted-foreground">
            Sua conta não tem permissão de administrador.
          </p>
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
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/app" className="text-sm font-semibold text-primary">
            ← Início
          </Link>
          <Link to="/painel" className="text-sm font-semibold text-primary">
            Painel do estabelecimento
          </Link>
          <Link to="/atendimento" className="text-sm font-semibold text-primary">
            Central de atendimento
          </Link>
        </div>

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

        <ErrorBoundary name="admin-activity">
          <ActivityMetricsCard />
        </ErrorBoundary>

        <div className="card-soft mt-5 p-5">
          <h2 className="text-lg font-bold">Receita e margem</h2>
          <ul className="mt-3 grid gap-1 text-sm">
            {Object.entries(overview?.revenueByCurrency ?? {}).length ? (
              Object.entries(overview?.revenueByCurrency ?? {}).map(([currency, cents]) => (
                <li key={currency} className="flex justify-between">
                  <span className="text-muted-foreground">Receita confirmada ({currency})</span>
                  <span className="font-semibold">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(
                      cents / 100,
                    )}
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
            Provedores: Efí {overview?.providers.efi ? "✓ configurado" : "⚠ não configurado"} ·
            Stripe {overview?.providers.stripe ? "✓ configurado" : "⚠ não configurado"}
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
                {health?.connection === "ok"
                  ? "✓ OK"
                  : health?.connection === "fail"
                    ? "⚠ Falha"
                    : "—"}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            A chave nunca é exibida nem enviada ao navegador.
          </p>
        </div>

        <StripeSettingsCard enabled={allowed} />

        <FeatureFlagsCard enabled={allowed} />


        <EfiSettingsCard enabled={allowed} />

        <PricingAdminCard enabled={allowed} />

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
