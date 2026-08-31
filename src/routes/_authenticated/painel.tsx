import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeDisplay } from "@/components/QRCodeDisplay";
import { TeamPanel } from "@/components/TeamPanel";
import { OfflineReadiness } from "@/components/OfflineReadiness";
import {
  getMyMerchant,
  createMerchant,
  getMerchantStats,
  setAvailability,
  updateMerchantProfile,
} from "@/lib/merchants.functions";
import { getMyQrCode, createQrCode, updateQrCode, regenerateQrCode } from "@/lib/qrcodes.functions";
import { listPlansForCountry, getMyBilling, startPlanCheckout } from "@/lib/billing.functions";
import { COUNTRIES } from "@/lib/billing/countries";
import { getLanguage } from "@/lib/languages";
import { supabase } from "@/integrations/supabase/client";
import { getMyAccess } from "@/lib/access.functions";

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({
    meta: [
      { title: "Painel do estabelecimento — Talk Global" },
      {
        name: "description",
        content: "Gerencie seu QR Code permanente, atendimento, uso e plano de assinatura.",
      },
      { property: "og:title", content: "Painel do estabelecimento — Talk Global" },
      { property: "og:description", content: "QR Code, atendimento, consumo e cobrança do seu ponto de tradução." },
    ],
  }),
  component: PainelPage,
});

function money(cents: number, currency: string) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100);
}

function PainelPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("restaurante");
  const [country, setCountry] = useState("BR");
  const [tab, setTab] = useState<"qr" | "equipe" | "uso" | "plano">("qr");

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

  const { data: qrState } = useQuery({
    queryKey: ["my-qr", merchant?.id],
    queryFn: () => getMyQrCode(),
    enabled: Boolean(merchant?.id),
  });
  const qr = qrState?.qr ?? null;

  const { data: billing } = useQuery({
    queryKey: ["my-billing", merchant?.id],
    queryFn: () => getMyBilling(),
    enabled: Boolean(merchant?.id),
  });

  const { data: catalog } = useQuery({
    queryKey: ["plans", merchant?.country],
    queryFn: () => listPlansForCountry({ data: { country: merchant?.country ?? "BR" } }),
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
    mutationFn: (patch: { country?: string; category?: string }) => updateMerchantProfile({ data: patch }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["my-merchant"] });
      void qc.invalidateQueries({ queryKey: ["plans"] });
    },
  });

  const qrUpdate = useMutation({
    mutationFn: (patch: { headline?: string; subline?: string; active?: boolean }) =>
      updateQrCode({ data: { qrId: qr!.id, ...patch } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-qr"] }),
  });

  const qrRegenerate = useMutation({
    mutationFn: () => regenerateQrCode({ data: { qrId: qr!.id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-qr"] }),
  });

  const qrCreate = useMutation({
    mutationFn: () => createQrCode(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-qr"] }),
  });

  const checkout = useMutation({
    mutationFn: (planCode: string) =>
      startPlanCheckout({
        data: {
          planCode,
          returnUrl: typeof window === "undefined" ? "" : `${window.location.origin}/painel`,
        },
      }),
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: ["my-billing"] });
      if (result.checkoutUrl && typeof window !== "undefined") window.location.href = result.checkoutUrl;
    },
  });

  if (isLoading) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Carregando painel…</p>
      </main>
    );
  }

  const qrUrl =
    qr && typeof window !== "undefined" ? `${window.location.origin}/q/${qr.public_code}` : `/q/${qr?.public_code ?? ""}`;

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-2xl px-5 py-10">
        <div className="flex items-center justify-between print:hidden">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-sm font-semibold text-primary">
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
              await supabase.auth.signOut();
              void navigate({ to: "/auth" });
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
                {["restaurante", "hotel", "quiosque", "locadora", "guia turístico", "loja", "posto turístico"].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ),
                )}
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
                CRIAR QR CODE PERMANENTE
              </button>
              {create.isError ? (
                <p className="text-sm text-destructive">Não foi possível criar. Tente novamente.</p>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-5">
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
                {merchant.available_languages.map((c: string) => `✓ ${getLanguage(c).label}`).join("  ")}
              </p>

              <button
                type="button"
                onClick={() => availability.mutate(!merchant.is_available)}
                className={`btn-base mt-4 w-full ${merchant.is_available ? "btn-primary" : "btn-secondary"}`}
              >
                {merchant.is_available ? "🟢 ESTOU DISPONÍVEL" : "⚪ INDISPONÍVEL — ATIVAR ATENDIMENTO"}
              </button>

              <div className="mt-4 grid gap-2">
                <label className="text-sm font-semibold text-muted-foreground">País de atividade</label>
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
              {(["qr", "equipe", "uso", "plano"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`btn-base flex-1 ${tab === t ? "btn-primary" : "btn-secondary"}`}
                >
                  {t === "qr" ? "QR CODE" : t === "equipe" ? "EQUIPE" : t === "uso" ? "USO" : "PLANO"}
                </button>
              ))}
            </div>

            {tab === "equipe" ? <TeamPanel merchantName={merchant?.name ?? "seu estabelecimento"} /> : null}


            {tab === "qr" && qr ? (
              <>
                <QRCodeDisplay merchantName={merchant.name} url={qrUrl} />
                <div className="card-soft grid gap-3 p-5 print:hidden">
                  <label className="text-sm font-semibold text-muted-foreground">Texto superior</label>
                  <input
                    defaultValue={qr.headline}
                    onBlur={(e) => qrUpdate.mutate({ headline: e.target.value })}
                    className="min-h-12 rounded-2xl border border-input bg-background px-4"
                  />
                  <label className="text-sm font-semibold text-muted-foreground">Texto inferior</label>
                  <input
                    defaultValue={qr.subline}
                    onBlur={(e) => qrUpdate.mutate({ subline: e.target.value })}
                    className="min-h-12 rounded-2xl border border-input bg-background px-4"
                  />
                  <p className="break-all text-sm text-muted-foreground">{qrUrl}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <button
                      type="button"
                      className="btn-base btn-secondary"
                      onClick={() => {
                        if (typeof navigator !== "undefined") void navigator.clipboard.writeText(qrUrl);
                      }}
                    >
                      COPIAR URL
                    </button>
                    <button
                      type="button"
                      className="btn-base btn-secondary"
                      onClick={() => qrUpdate.mutate({ active: !qr.active })}
                    >
                      {qr.active ? "DESATIVAR QR" : "REATIVAR QR"}
                    </button>
                    <button
                      type="button"
                      className="btn-base btn-secondary"
                      onClick={() => {
                        if (confirm("Regenerar invalida o QR impresso atual. Continuar?")) qrRegenerate.mutate();
                      }}
                    >
                      REGENERAR QR
                    </button>
                  </div>
                </div>
              </>
            ) : null}

            {tab === "qr" && !qr ? (
              <div className="card-soft grid gap-3 p-5">
                <h2 className="text-lg font-semibold">QR Code de atendimento</h2>
                {qrState?.canCreate ? (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Seu pacote está ativo. Gere o QR do seu ponto de atendimento.
                    </p>
                    <button
                      type="button"
                      className="btn-base btn-primary"
                      disabled={qrCreate.isPending}
                      onClick={() => qrCreate.mutate()}
                    >
                      {qrCreate.isPending ? "GERANDO…" : "GERAR QR CODE"}
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">
                      {qrState?.lockedReason ?? "Escolha um pacote e conclua o pagamento para liberar o QR Code."}
                    </p>
                    <button type="button" className="btn-base btn-primary" onClick={() => setTab("plano")}>
                      VER PACOTES
                    </button>
                  </>
                )}
              </div>
            ) : null}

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
                  <h2 className="text-lg font-bold">Assinatura</h2>
                  <p className="mt-1 text-muted-foreground">
                    Status: {billing?.merchant.billing_status ?? "trial"}
                    {billing?.subscription?.planName ? ` · ${billing.subscription.planName}` : ""}
                  </p>
                  {billing?.subscription?.current_period_end ? (
                    <p className="text-sm text-muted-foreground">
                      Próxima cobrança:{" "}
                      {new Date(billing.subscription.current_period_end).toLocaleDateString("pt-BR")}
                    </p>
                  ) : null}
                </div>

                {(catalog?.plans ?? []).map((p) => (
                  <div key={p.code} className="card-soft p-5">
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-lg font-bold">{p.name}</h3>
                      <p className="font-display text-2xl font-extrabold">
                        {money(p.amountCents, p.currency)}
                        <span className="text-sm font-normal text-muted-foreground">/mês</span>
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {p.monthlyMinutes} min/mês · até {p.maxConcurrentSessions} sessões simultâneas · sessões de
                      até {p.maxSessionMinutes} min
                    </p>
                    <button
                      type="button"
                      disabled={checkout.isPending}
                      onClick={() => checkout.mutate(p.code)}
                      className="btn-base btn-primary mt-4 w-full disabled:opacity-50"
                    >
                      ASSINAR {p.name.toUpperCase()}
                    </button>
                  </div>
                ))}

                {checkout.data?.status === "requires_configuration" ? (
                  <p className="text-sm text-warning-foreground">{checkout.data.message}</p>
                ) : null}
                {checkout.data?.pixCode ? (
                  <div className="card-soft p-5">
                    <h3 className="font-bold">Pix copia e cola</h3>
                    <p className="mt-2 break-all text-xs text-muted-foreground">{checkout.data.pixCode}</p>
                  </div>
                ) : null}
                {checkout.isError ? (
                  <p className="text-sm text-destructive">
                    Não foi possível iniciar o pagamento agora. Tente novamente.
                  </p>
                ) : null}

                {(billing?.payments ?? []).length ? (
                  <div className="card-soft p-5">
                    <h3 className="font-bold">Histórico</h3>
                    <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">
                      {billing!.payments.map((pay) => (
                        <li key={pay.id}>
                          {new Date(pay.created_at).toLocaleDateString("pt-BR")} ·{" "}
                          {money(pay.amount_cents, pay.currency)} · {pay.provider} · {pay.status}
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
