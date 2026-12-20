import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QrCodesPanel } from "@/components/QrCodesPanel";
import { TeamPanel } from "@/components/TeamPanel";
import { ListingEditor } from "@/components/site/ListingEditor";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { OfflineReadiness } from "@/components/OfflineReadiness";
import {
  getMyMerchant,
  createMerchant,
  getMerchantStats,
  setAvailability,
  updateMerchantProfile,
} from "@/lib/merchants.functions";
import {
  listMinutePackagesForCountry,
  getMyBilling,
  startPackagePurchase,
  getPaymentState,
} from "@/lib/billing.functions";
import { COUNTRIES } from "@/lib/billing/countries";
import { getLanguage } from "@/lib/languages";
import { supabase } from "@/integrations/supabase/client";
import { getMyAccess } from "@/lib/access.functions";

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Painel do estabelecimento — TouristTalk" },
      {
        name: "description",
        content: "Gerencie seus QR Codes, equipe, atendimento, vitrine e recargas de minutos pré-pagos no TouristTalk.",
      },
      { property: "og:title", content: "Painel do estabelecimento — TouristTalk" },
      {
        property: "og:description",
        content: "QR Code, atendimento, consumo e cobrança do seu ponto de tradução.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PainelPage,
});

function money(cents: number, currency: string) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100);
}

function checkoutError(error: unknown) {
  if (error instanceof Error) return error.message.replace(/^Error:\s*/, "");
  return "Não foi possível iniciar o pagamento agora. Tente novamente.";
}

/** Exibição do Pix: QR Code, copia e cola e status vindo do servidor. */
function PixPayment({
  code,
  image,
  state,
}: {
  code: string;
  image: string | null;
  state: string;
}) {
  const [copied, setCopied] = useState(false);
  const src = image
    ? image.startsWith("data:")
      ? image
      : `data:image/png;base64,${image}`
    : null;

  return (
    <div className="card-soft flex flex-col items-center gap-4 p-5 text-center">
      <h3 className="font-bold">Pague com Pix</h3>
      {src ? (
        <img src={src} alt="QR Code Pix para pagamento do pacote" className="h-48 w-48" />
      ) : null}
      <div className="w-full">
        <p className="text-sm font-medium">Pix copia e cola</p>
        <p className="mt-2 break-all text-xs text-muted-foreground">{code}</p>
        <button
          type="button"
          className="btn-base btn-secondary mt-3 w-full"
          onClick={() => {
            void navigator.clipboard.writeText(code).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          }}
        >
          {copied ? "CÓDIGO COPIADO" : "COPIAR CÓDIGO"}
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        {state === "PAID"
          ? "Pagamento confirmado. Seus minutos já foram creditados."
          : state === "EXPIRED"
            ? "Esta cobrança expirou. Gere um novo Pix para continuar."
            : "Aguardando a confirmação do banco… esta tela atualiza sozinha."}
      </p>
    </div>
  );
}

function PainelPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("restaurante");
  const [country, setCountry] = useState("BR");
  const [tab, setTab] = useState<"qr" | "equipe" | "uso" | "plano" | "vitrine">("qr");

  const { data: merchant, isLoading } = useQuery({
    queryKey: ["my-merchant"],
    queryFn: () => getMyMerchant(),
  });

  const { data: access } = useQuery({ queryKey: ["my-access"], queryFn: () => getMyAccess() });

  // Colaborador convidado não gerencia estabelecimento: vai direto para a central.
  useEffect(() => {
    if (!isLoading && !merchant && access && !access.merchant && access.attendant) {
      void navigate({ to: "/atendimento", replace: true });
    }
  }, [isLoading, merchant, access, navigate]);

  const { data: stats } = useQuery({
    queryKey: ["merchant-stats", merchant?.id],
    queryFn: () => getMerchantStats({ data: { merchantId: merchant!.id } }),
    enabled: Boolean(merchant?.id),
    refetchInterval: 30000,
  });

  const { data: billing } = useQuery({
    queryKey: ["my-billing", merchant?.id],
    queryFn: () => getMyBilling(),
    enabled: Boolean(merchant?.id),
  });

  const {
    data: catalog,
    isLoading: catalogLoading,
    isError: catalogError,
  } = useQuery({
    queryKey: ["minute-packages", merchant?.country],
    queryFn: () => listMinutePackagesForCountry({ data: { country: merchant?.country ?? "BR" } }),
    enabled: Boolean(merchant?.id),
  });

  const create = useMutation({
    mutationFn: () => createMerchant({ data: { name, category, country } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-merchant"] }),
  });

  const availability = useMutation({
    mutationFn: (available: boolean) => setAvailability({ data: { available } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-merchant"] }),
  });

  const profile = useMutation({
    mutationFn: (patch: { country?: string; category?: string }) =>
      updateMerchantProfile({ data: patch }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["my-merchant"] });
      void qc.invalidateQueries({ queryKey: ["plans"] });
    },
  });

  const [paymentId, setPaymentId] = useState<string | null>(null);

  // Recarga pré-paga: o navegador envia só o código do pacote. Preço e
  // minutos são resolvidos no servidor; nada aqui credita saldo.
  const checkout = useMutation({
    mutationFn: (packageCode: string) =>
      startPackagePurchase({
        data: {
          packageCode,
          scope: "merchant",
          returnUrl: typeof window === "undefined" ? "" : `${window.location.origin}/painel`,
        },
      }),
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: ["my-billing"] });
      if (!result.success) return;
      setPaymentId(result.paymentId ?? null);
      if (result.checkoutUrl && typeof window !== "undefined")
        window.location.href = result.checkoutUrl;
    },
  });

  // Polling: o estado só muda quando o provedor confirma o pagamento.
  const paymentState = useQuery({
    queryKey: ["payment-state", paymentId],
    enabled: Boolean(paymentId),
    refetchInterval: 5000,
    queryFn: () => getPaymentState({ data: { paymentId: paymentId! } }),
  });

  useEffect(() => {
    if (paymentState.data?.state === "PAID") {
      setPaymentId(null);
      void qc.invalidateQueries({ queryKey: ["my-billing"] });
      void qc.invalidateQueries({ queryKey: ["my-merchant"] });
    }
  }, [paymentState.data?.state, qc]);

  if (isLoading) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Carregando painel…</p>
      </main>
    );
  }

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-2xl px-5 py-10">
        <div className="flex items-center justify-between print:hidden">
          <div className="flex items-center gap-4">
            <Link to="/app" className="text-sm font-semibold text-primary">
              ← Início
            </Link>
            {access?.admin ? (
              <Link to="/admin" className="text-sm font-semibold text-primary">
                Administração da plataforma
              </Link>
            ) : null}
          </div>
          <button
            type="button"
            className="text-sm font-semibold text-muted-foreground"
            onClick={async () => {
              await qc.cancelQueries();
              qc.clear();
              await supabase.auth.signOut();
              void navigate({ to: "/auth", replace: true });
            }}
          >
            Sair
          </button>
        </div>

        {!merchant ? (
          <div className="card-soft mt-6 p-5">
            <h1 className="text-2xl font-extrabold">Criar ponto de tradução</h1>
            <div className="mt-4 grid gap-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome do estabelecimento"
                className="min-h-14 rounded-2xl border border-input bg-background px-4 text-base"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-14 rounded-2xl border border-input bg-background px-4 text-base"
              >
                {[
                  "restaurante",
                  "hotel",
                  "quiosque",
                  "locadora",
                  "guia turístico",
                  "loja",
                  "posto turístico",
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <label className="text-sm font-semibold text-muted-foreground">
                Confirme o país do estabelecimento
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="min-h-14 rounded-2xl border border-input bg-background px-4 text-base"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.currency})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={create.isPending || name.trim().length < 2}
                onClick={() => create.mutate()}
                className="btn-base btn-primary w-full disabled:opacity-50"
              >
                CRIAR MEU ESTABELECIMENTO
              </button>
              <p className="text-xs text-muted-foreground">
                Cadastro grátis, sem cartão. O QR Code do seu comércio é liberado ao ativar um pacote de minutos (consulte a tabela oficial em Recarga / Planos).
              </p>
              {create.isError ? (
                <p className="text-sm text-destructive">Não foi possível criar. Tente novamente.</p>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-5">
            {!merchant.is_available ? (
              <div className="card-soft border-2 border-primary p-5 print:hidden">
                <p className="font-extrabold text-foreground">⚪ Seu ponto está offline — os turistas ainda não conseguem chamar você.</p>
                {(billing?.remainingMinutes ?? 0) <= 0 ? (
                  <p className="mt-2 rounded-xl bg-destructive/10 p-3 text-xs font-medium text-destructive">
                    Você está com 0 minutos disponíveis. Adquira um pacote de minutos na aba Recarga para liberar o QR Code e atender turistas.
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={() => availability.mutate(true)}
                  disabled={(billing?.remainingMinutes ?? 0) <= 0 || availability.isPending}
                  className="btn-base btn-primary mt-3 w-full disabled:opacity-50"
                >
                  🟢 Ficar disponível agora
                </button>
                {(billing?.remainingMinutes ?? 0) <= 0 ? (
                  <button
                    type="button"
                    onClick={() => setTab("plano")}
                    className="btn-base btn-secondary mt-2 w-full"
                  >
                    Ver pacotes de minutos
                  </button>
                ) : (
                  <Link to="/atendimento" className="btn-base btn-secondary mt-2 w-full">
                    🎧 Abrir a Central de Atendimento
                  </Link>
                )}
              </div>
            ) : null}
            <div className="card-soft p-5 print:hidden">
              <p className="text-xs font-bold uppercase tracking-widest text-primary">Guia de boas-vindas</p>
              <ol className="mt-2 grid gap-2 text-sm text-foreground">
                <li><strong>1.</strong> Teste com um colega em dois celulares: <Link to="/demo" className="font-semibold text-primary underline">simular conversa</Link>.</li>
                <li><strong>2.</strong> Imprima ou mostre seu QR Code (aba QR Codes abaixo) no balcão, mesa, quarto, crachá ou carro.</li>
                <li><strong>3.</strong> Fique disponível e abra a Central de Atendimento para receber os turistas.</li>
              </ol>
              <p className="mt-2 text-xs text-muted-foreground">Para o turista é sempre grátis. Você só usa minutos quando atende.</p>
            </div>
            <div className="card-soft p-5 print:hidden">
              <h1 className="text-2xl font-extrabold">{merchant.name}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {merchant.country} · {merchant.currency} · {merchant.timezone}
              </p>
              <p className="mt-1 text-muted-foreground">
                Idioma principal: {getLanguage(merchant.native_language).label}
              </p>
              <p className="mt-1 text-muted-foreground">
                Idiomas disponíveis:{" "}
                {merchant.available_languages
                  .map((c: string) => `✓ ${getLanguage(c).label}`)
                  .join("  ")}
              </p>

              <button
                type="button"
                onClick={() => availability.mutate(!merchant.is_available)}
                className={`btn-base mt-4 w-full ${merchant.is_available ? "btn-primary" : "btn-secondary"}`}
              >
                {merchant.is_available
                  ? "🟢 ESTOU DISPONÍVEL"
                  : "⚪ INDISPONÍVEL — ATIVAR ATENDIMENTO"}
              </button>

              <div className="mt-4 grid gap-2">
                <label className="text-sm font-semibold text-muted-foreground">
                  País de atividade
                </label>
                <select
                  value={merchant.country}
                  onChange={(e) => profile.mutate({ country: e.target.value })}
                  className="min-h-12 rounded-2xl border border-input bg-background px-4 text-base"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="print:hidden">
              <Link to="/atendimento" className="btn-base btn-primary w-full">
                🎧 ABRIR CENTRAL DE ATENDIMENTO
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
              {(["qr", "equipe", "vitrine", "uso", "plano"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`btn-base flex-1 ${tab === t ? "btn-primary" : "btn-secondary"}`}
                >
                  {t === "qr"
                    ? "QR CODE"
                    : t === "vitrine"
                      ? "VITRINE"
                    : t === "equipe"
                      ? "EQUIPE"
                      : t === "uso"
                        ? "USO"
                        : "RECARGA"}
                </button>
              ))}
            </div>

            {tab === "equipe" ? (
              <TeamPanel
                merchantName={merchant?.name ?? "seu estabelecimento"}
                hasMinutes={(billing?.remainingMinutes ?? 0) > 0}
                onSeePlans={() => setTab("plano")}
              />
            ) : null}

            {tab === "vitrine" ? (
              <ErrorBoundary name="vitrine-editor">
                <ListingEditor />
              </ErrorBoundary>
            ) : null}

            {tab === "qr" ? <QrCodesPanel onSeePlans={() => setTab("plano")} /> : null}

            {tab === "uso" ? (
              <div className="grid grid-cols-2 gap-3 print:hidden sm:grid-cols-4">
                {[
                  ["Sessões hoje", stats?.sessionsToday ?? 0],
                  ["Minutos hoje", stats?.minutesToday ?? 0],
                  ["Minutos no mês", stats?.minutesMonth ?? 0],
                  ["Ativas agora", stats?.activeNow ?? 0],
                ].map(([label, value]) => (
                  <div key={String(label)} className="card-soft p-4 text-center">
                    <p className="font-display text-3xl font-extrabold">{value}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
            ) : null}

            {tab === "plano" ? (
              <div className="grid gap-4 print:hidden">
                <OfflineReadiness languages={merchant?.available_languages ?? []} />

                <div className="card-soft p-5">
                  <h2 className="text-lg font-bold">Recarga de minutos</h2>
                  <p className="mt-1 text-muted-foreground">
                    Você compra minutos quando precisar. Não há assinatura nem renovação
                    automática, e o saldo é o mesmo nos modos Turista e Comerciante.
                  </p>
                </div>

                {catalogLoading ? (
                  <p className="text-sm text-muted-foreground">Carregando pacotes…</p>
                ) : null}
                {catalogError ? (
                  <p className="text-sm text-destructive">
                    Não foi possível carregar os pacotes. Atualize a página e tente novamente.
                  </p>
                ) : null}
                {!catalogLoading && !catalogError && (catalog?.packages.length ?? 0) === 0 ? (
                  <p className="text-sm text-destructive">
                    Nenhum pacote está disponível para este país no momento.
                  </p>
                ) : null}

                {(catalog?.packages ?? []).map((p) => (
                  <div
                    key={p.code}
                    className={`card-soft p-5 ${p.featured ? "border-2 border-primary" : ""}`}
                  >
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-lg font-bold">{p.name}</h3>
                      <p className="font-display text-2xl font-extrabold">
                        {money(p.amountCents, p.currency)}
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {p.minutes} minutos · {money(p.amountCents / p.minutes, p.currency)} por
                      minuto
                    </p>
                    <button
                      type="button"
                      disabled={checkout.isPending}
                      onClick={() => checkout.mutate(p.code)}
                      className="btn-base btn-primary mt-4 w-full disabled:opacity-50"
                    >
                      RECARREGAR {p.minutes} MIN
                    </button>
                  </div>
                ))}

                {checkout.data && !checkout.data.success ? (
                  <div className="card-soft border-destructive/40 p-5">
                    <p className="text-sm font-semibold text-destructive">
                      {checkout.data.userMessage}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Referência: {checkout.data.code}
                    </p>
                  </div>
                ) : null}
                {checkout.data?.success && checkout.data.status === "requires_configuration" ? (
                  <p className="text-sm text-warning-foreground">{checkout.data.message}</p>
                ) : null}
                {checkout.data?.success && checkout.data.pixCode ? (
                  <PixPayment
                    code={checkout.data.pixCode}
                    image={checkout.data.pixQrCodeImage}
                    state={paymentState.data?.state ?? "PIX_AVAILABLE"}
                  />
                ) : null}
                {checkout.isError ? (
                  <p className="text-sm text-destructive">{checkoutError(checkout.error)}</p>
                ) : null}

                {(billing?.payments ?? []).length ? (
                  <div className="card-soft p-5">
                    <h3 className="font-bold">Histórico de recargas</h3>
                    <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">
                      {billing!.payments.map((pay) => (
                        <li key={pay.id}>
                          {new Date(pay.created_at).toLocaleDateString("pt-BR")} ·{" "}
                          {money(pay.amount_cents, pay.currency)} · {pay.status}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </main>
  );
}
