import { useEffect, useState } from "react";
import { ENABLED_LANGUAGES as LANGUAGES } from "@/lib/languages";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getOfflineCoverage } from "@/lib/offline.functions";
import { claimReferral, getMyReferrals } from "@/lib/referrals.functions";

export const PENDING_REFERRAL_KEY = "tt.referral.code";
const TRIP_LANGS_KEY = "tt.offline.trip-languages";

/** Idiomas escolhidos para a viagem, guardados neste aparelho. */
function TripLanguages() {
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { setSelected(JSON.parse(window.localStorage.getItem(TRIP_LANGS_KEY) ?? "[]")); } catch { /* ignore */ }
  }, []);
  const toggle = (code: string) => {
    const next = selected.includes(code) ? selected.filter((c) => c !== code) : [...selected, code];
    setSelected(next);
    try { window.localStorage.setItem(TRIP_LANGS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };
  const names = LANGUAGES.filter((l) => selected.includes(l.code)).map((l) => l.label);
  return (
    <div className="mt-4 rounded-lg border border-border p-3">
      <p className="text-sm font-semibold text-foreground">Idiomas da sua viagem</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {names.length ? `✅ Salvo neste celular: ${names.join(", ")}` : "Nenhum idioma escolhido ainda."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
        >
          {open ? "Concluir" : "Configurar idiomas da viagem"}
        </button>
        <Link
          to="/app/interprete"
          className="inline-flex rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
        >
          Abrir Intérprete de Bolso
        </Link>
      </div>
      {open ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              aria-pressed={selected.includes(l.code)}
              onClick={() => toggle(l.code)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${selected.includes(l.code) ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:bg-muted"}`}
            >
              {l.label}
            </button>
          ))}
        </div>
      ) : null}
      <p className="mt-2 text-xs text-muted-foreground">
        A tradução de voz precisa de internet. Sem sinal, seu acesso de emergência continua garantido.
      </p>
    </div>
  );
}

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
      <div id="modo-offline" className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-muted-foreground">🛡️ Modo offline de emergência</p>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${days > 0 ? "bg-success/15 text-foreground" : "bg-destructive/10 text-destructive"}`}>
            {coverage.isPending ? "Verificando…" : days > 0 ? "Ativo" : until ? "Expirado" : "Inativo"}
          </span>
        </div>
        {days > 0 ? (
          <>
            <p className="mt-3 text-4xl font-black text-foreground">
              {days} <span className="text-lg font-semibold">{days === 1 ? "dia restante" : "dias restantes"}</span>
            </p>
            {until ? (
              <p className="mt-1 text-xs text-muted-foreground">Até {new Date(until).toLocaleDateString("pt-BR")}</p>
            ) : null}
            {days <= 3 ? (
              <p className="mt-3 rounded-lg bg-warning/10 p-2 text-sm text-foreground">
                Faltam poucos dias. Indique um amigo para ganhar +10 dias ou recarregue minutos quando tiver internet.
              </p>
            ) : null}
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Use quando estiver sem sinal: estrada, voo, barco, trilha.</li>
              <li>Abra o TouristTalk ainda com internet para manter o acesso atualizado.</li>
            </ul>
            <TripLanguages />
          </>
        ) : (
          <>
            <p className="mt-3 text-sm text-muted-foreground">
              {until
                ? "Sua cobertura terminou. Recarregue minutos para liberar novamente."
                : "Sem cobertura ativa."}{" "}
              Recarga de 100 min libera 7 dias; 250 ou 500 min liberam 15 dias. Cada indicação qualificada dá +10 dias.
            </p>
            <Link to="/pricing" className="mt-3 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
              Recarregar minutos
            </Link>
          </>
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
