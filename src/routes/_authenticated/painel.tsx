import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeDisplay } from "@/components/QRCodeDisplay";
import { getMyMerchant, createMerchant, getMerchantStats } from "@/lib/merchants.functions";
import { getLanguage } from "@/lib/languages";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({
    meta: [
      { title: "Painel do estabelecimento — Falaí" },
      {
        name: "description",
        content: "Gere o QR Code do seu ponto de tradução e acompanhe sessões e minutos utilizados.",
      },
      { property: "og:title", content: "Painel do estabelecimento — Falaí" },
      { property: "og:description", content: "QR Code, idiomas e consumo do seu ponto de tradução." },
    ],
  }),
  component: PainelPage,
});

function PainelPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("restaurante");

  const { data: merchant, isLoading } = useQuery({
    queryKey: ["my-merchant"],
    queryFn: () => getMyMerchant(),
  });

  const { data: stats } = useQuery({
    queryKey: ["merchant-stats", merchant?.id],
    queryFn: () => getMerchantStats({ data: { merchantId: merchant!.id } }),
    enabled: Boolean(merchant?.id),
    refetchInterval: 30000,
  });

  const create = useMutation({
    mutationFn: () => createMerchant({ data: { name, category } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-merchant"] }),
  });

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
          <Link to="/" className="text-sm font-semibold text-primary">
            ← Início
          </Link>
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
              <button
                type="button"
                disabled={create.isPending || name.trim().length < 2}
                onClick={() => create.mutate()}
                className="btn-base btn-primary w-full disabled:opacity-50"
              >
                GERAR QR CODE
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
              <p className="mt-1 text-muted-foreground">
                Idioma principal: {getLanguage(merchant.native_language).label}
              </p>
              <p className="mt-1 text-muted-foreground">
                Idiomas disponíveis:{" "}
                {merchant.available_languages.map((c: string) => `✓ ${getLanguage(c).label}`).join("  ")}
              </p>
              <Link
                to="/t/$slug"
                params={{ slug: merchant.slug }}
                className="btn-base btn-secondary mt-4 w-full"
              >
                ABRIR PÁGINA DO TURISTA
              </Link>
            </div>

            <QRCodeDisplay
              merchantName={merchant.name}
              url={
                typeof window === "undefined"
                  ? `/t/${merchant.slug}`
                  : `${window.location.origin}/t/${merchant.slug}`
              }
            />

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
          </div>
        )}
      </div>
    </main>
  );
}
