import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getOfflineCoverage } from "@/lib/offline.functions";
import { claimReferral, getMyReferrals } from "@/lib/referrals.functions";

export const PENDING_REFERRAL_KEY = "tt.referral.code";

/** Cobertura offline (dias) separada dos minutos online + convite por WhatsApp. */
export function OfflineCoverageCard() {
  const qc = useQueryClient();
  const coverage = useQuery({ queryKey: ["offline-coverage"], queryFn: () => getOfflineCoverage() });
  const referrals = useQuery({ queryKey: ["my-referrals"], queryFn: () => getMyReferrals() });

  // Código guardado pelo link /r/CODIGO: registra uma única vez após o login.
  useEffect(() => {
    let code: string | null = null;
    try { code = window.localStorage.getItem(PENDING_REFERRAL_KEY); } catch { return; }
    if (!code) return;
    claimReferral({ data: { code } })
      .catch(() => null)
      .finally(() => {
        try { window.localStorage.removeItem(PENDING_REFERRAL_KEY); } catch { /* ignore */ }
        qc.invalidateQueries({ queryKey: ["my-referrals"] });
      });
  }, [qc]);

  const days = coverage.data?.remainingDays ?? 0;
  const until = coverage.data?.validUntil;
  const ref = referrals.data && referrals.data.enabled ? referrals.data : null;
  const shareText = ref
    ? `Viajando? Uso o TouristTalk para conversar em qualquer idioma pelo celular. Entre pelo meu link: ${ref.link}`
    : "";

  return (
    <section className="mt-8 grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-border bg-card p-5">
        <p className="text-sm font-semibold text-muted-foreground">Cobertura offline de emergência</p>
        {days > 0 ? (
          <>
            <p className="mt-3 text-4xl font-black text-foreground">
              {days} <span className="text-lg font-semibold">{days === 1 ? "dia restante" : "dias restantes"}</span>
            </p>
            {until ? (
              <p className="mt-1 text-xs text-muted-foreground">Até {new Date(until).toLocaleDateString("pt-BR")}</p>
            ) : null}
            {days <= 3 ? (
              <p className="mt-3 text-sm text-foreground">
                Faltam poucos dias. Indique um amigo para ganhar +10 dias ou recarregue minutos quando tiver internet.
              </p>
            ) : null}
          </>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Sem cobertura ativa. Cada recarga paga libera 7 ou 15 dias, e cada indicação qualificada dá +10 dias.
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Não gasta seus minutos. É só para emergências: o modo online continua sendo o recomendado.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <p className="text-sm font-semibold text-muted-foreground">Indique e ganhe dias offline</p>
        {ref ? (
          <>
            <p className="mt-3 text-sm text-foreground">
              Seu amigo ganha +3 dias e você ganha +10 dias quando ele fizer a primeira recarga.
            </p>
            <p className="mt-3 break-all rounded-lg bg-muted px-3 py-2 text-sm font-mono text-foreground">{ref.link}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
              >
                Compartilhar no WhatsApp
              </a>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(ref.link).catch(() => null)}
                className="inline-flex rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
              >
                Copiar link
              </button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {ref.invited} convidados · {ref.qualified} qualificados
            </p>
          </>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            {referrals.isPending ? "Carregando…" : "O programa de indicação será liberado em breve."}
          </p>
        )}
      </div>
    </section>
  );
}
