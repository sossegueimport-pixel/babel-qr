import { useEffect, useState } from "react";
import { ENABLED_LANGUAGES as LANGUAGES } from "@/lib/languages";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getOfflineUsageDays, syncOfflineUsageDays } from "@/lib/offline.functions";
import { claimReferral, getMyReferrals } from "@/lib/referrals.functions";

export const PENDING_REFERRAL_KEY = "tt.referral.code";
const TRIP_LANGS_KEY = "tt.offline.trip-languages";
const PENDING_DAYS_KEY = "tt.offline.pending-days";

function readPending(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(window.localStorage.getItem(PENDING_DAYS_KEY) ?? "[]"); } catch { return []; }
}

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
  const usage = useQuery({ queryKey: ["offline-usage-days"], queryFn: () => getOfflineUsageDays() });
  const [confirm, setConfirm] = useState(false);
  const [, force] = useState(0);
  // Fila local: dias de conversa offline são enviados quando a internet volta.
  const syncPending = () => {
    force((n) => n + 1);
    const dates = readPending();
    if (!dates.length || !navigator.onLine) return;
    syncOfflineUsageDays({ data: { dates } })
      .then((bal) => {
        try { window.localStorage.removeItem(PENDING_DAYS_KEY); } catch { /* ignore */ }
        qc.setQueryData(["offline-usage-days"], bal);
        force((n) => n + 1);
      })
      .catch(() => null);
  };
  useEffect(() => {
    syncPending();
    window.addEventListener("online", syncPending);
    return () => window.removeEventListener("online", syncPending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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

  const pending = readPending();
  const today = new Date().toISOString().slice(0, 10);
  const localToday = pending.includes(today);
  const usedToday = (usage.data?.usedToday ?? false) || localToday;
  const days = Math.max(0, (usage.data?.availableDays ?? 0) - (localToday && !usage.data?.usedToday ? 1 : 0));
  const until = usage.data?.expiresAt;
  const hadAny = (usage.data?.totalDays ?? 0) > 0;
  const ref = referrals.data && referrals.data.enabled ? referrals.data : null;
  const shareText = ref
    ? `Viajando? Uso o TouristTalk para conversar em qualquer idioma pelo celular. Entre pelo meu link: ${ref.link}`
    : "";

  const startOffline = () => {
    const next = [...new Set([...readPending(), today])];
    try { window.localStorage.setItem(PENDING_DAYS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    setConfirm(false);
    syncPending();
  };

  return (
    <section className="mt-8 grid gap-4 md:grid-cols-2">
      <div id="modo-offline" className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-muted-foreground">🛡️ Modo offline de emergência</p>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${days > 0 || usedToday ? "bg-success/15 text-foreground" : "bg-destructive/10 text-destructive"}`}>
            {usage.isPending ? "Verificando…" : usedToday ? "Diária de hoje ativa" : days > 0 ? "Pronto para viajar" : "Inativo"}
          </span>
        </div>
        {days > 0 || usedToday ? (
          <>
            <p className="mt-3 text-4xl font-black text-foreground">
              {days} <span className="text-lg font-semibold">{days === 1 ? "diária guardada" : "diárias guardadas"}</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Só desconta 1 diária quando você <strong>inicia uma conversa sem internet</strong>. Queda de sinal sem
              conversa não desconta. Dias sem uso não descontam. Várias conversas no mesmo dia = 1 diária.
            </p>
            {until ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Suas diárias ficam guardadas por 12 meses (até {new Date(until).toLocaleDateString("pt-BR")}).
              </p>
            ) : null}
            {usedToday ? (
              <p className="mt-3 rounded-lg bg-success/10 p-2 text-sm text-foreground">
                ✅ Diária de hoje ativa: converse sem internet quantas vezes precisar até 23:59.
              </p>
            ) : confirm ? (
              <div className="mt-3 rounded-lg border border-warning bg-warning/10 p-3 text-sm text-foreground">
                <p className="font-semibold">Você está sem internet?</p>
                <p className="mt-1">
                  Iniciar esta conversa vai usar 1 diária para cobrir todo o dia de hoje (restarão {days - 1}).
                  As demais conversas de hoje não gastam outra diária.
                </p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={startOffline} className="rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground">
                    Iniciar conversa offline
                  </button>
                  <button type="button" onClick={() => setConfirm(false)} className="rounded-lg border border-border px-3 py-2 text-sm font-semibold">
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirm(true)} className="mt-3 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
                Iniciar conversa sem internet
              </button>
            )}
            {days <= 3 && !usedToday ? (
              <p className="mt-3 rounded-lg bg-warning/10 p-2 text-sm text-foreground">
                Restam poucas diárias. Indique um amigo para ganhar +10 ou recarregue minutos quando tiver internet.
              </p>
            ) : null}
            <TripLanguages />
          </>
        ) : (
          <>
            <p className="mt-3 text-sm text-muted-foreground">
              {hadAny
                ? "Suas diárias acabaram. Recarregue minutos para liberar novamente."
                : "Nenhuma diária guardada."}{" "}
              Recarga de 100 min libera 7 diárias; 250 ou 500 min liberam 15. Cada indicação qualificada dá +10. Só desconta nos dias em que você iniciar uma conversa sem internet.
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
