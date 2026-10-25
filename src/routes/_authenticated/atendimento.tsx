import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  getAttendantContext,
  getAttendantQueue,
  setAvailability,
  acceptOffer,
  declineOffer,
  completeAttendance,
  type AttendantStatus,
} from "@/lib/attendant.functions";
import { TranslationSession } from "@/components/TranslationSession";
import { getLanguage } from "@/lib/languages";

export const Route = createFileRoute("/_authenticated/atendimento")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Central de atendimento — TouristTalk" },
      {
        name: "description",
        content: "Fique disponível, receba solicitações de visitantes e atenda em qualquer idioma em tempo real.",
      },
      { property: "og:title", content: "Central de atendimento — TouristTalk" },
      { property: "og:description", content: "Fila, aceite de chamadas e tradução em tempo real para sua equipe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AtendimentoPage,
});

type Live = {
  requestId: string;
  sessionId: string;
  sourceLanguage: string;
  targetLanguage: string;
};

function AtendimentoPage() {
  const qc = useQueryClient();
  const changeStatus = useServerFn(setAvailability);
  const accept = useServerFn(acceptOffer);
  const decline = useServerFn(declineOffer);
  const complete = useServerFn(completeAttendance);

  const [live, setLive] = useState<Live | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: me, isLoading } = useQuery({
    queryKey: ["attendant-context"],
    queryFn: () => getAttendantContext(),
  });

  const { data: queue } = useQuery({
    queryKey: ["attendant-queue"],
    queryFn: () => getAttendantQueue(),
    enabled: Boolean(me) && !live,
    refetchInterval: 4000,
  });

  if (isLoading) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Carregando…</p>
      </main>
    );
  }

  if (!me) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
        <div className="card-soft max-w-sm p-6 text-center">
          <h1 className="text-2xl font-bold">Sem perfil de atendimento</h1>
          <p className="mt-2 text-muted-foreground">
            Peça ao responsável do estabelecimento para incluir você na equipe de atendentes.
          </p>
          <Link to="/painel" className="btn-base btn-secondary mt-5 w-full">
            Ir para o painel
          </Link>
        </div>
      </main>
    );
  }

  async function setStatus(status: AttendantStatus) {
    setError(null);
    try {
      await changeStatus({ data: { status } });
      await qc.invalidateQueries({ queryKey: ["attendant-context"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível atualizar seu estado.");
    }
  }

  async function onAccept(requestId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await accept({ data: { requestId } });
      setLive({
        requestId: res.requestId,
        sessionId: res.sessionId,
        sourceLanguage: res.sourceLanguage,
        targetLanguage: res.targetLanguage,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível aceitar este atendimento.");
      await qc.invalidateQueries({ queryKey: ["attendant-queue"] });
    } finally {
      setBusy(false);
    }
  }

  if (live) {
    return (
      <main className="surface-gradient min-h-screen px-5 py-8">
        <div className="mx-auto max-w-md">
          <p className="mb-4 text-center text-sm font-semibold text-muted-foreground">
            Atendimento em andamento — {getLanguage(live.targetLanguage).flag}{" "}
            {getLanguage(live.targetLanguage).label}
          </p>
          <TranslationSession
            merchantSlug={null}
            sourceLanguage={live.sourceLanguage}
            targetLanguage={live.targetLanguage}
            existingSessionId={live.sessionId}
            roomKey={`session:${live.sessionId}`}
            role="host"
            onEnded={() => {
              const id = live.requestId;
              setLive(null);
              void complete({ data: { requestId: id } }).finally(() =>
                qc.invalidateQueries({ queryKey: ["attendant-queue"] }),
              );
            }}
          />
        </div>
      </main>
    );
  }

  const offer = queue?.offer ?? null;
  const status = me.status;

  return (
    <main className="surface-gradient min-h-screen px-5 py-8">
      <div className="mx-auto grid max-w-md gap-5">
        <header className="card-soft p-5">
          <p className="text-sm text-muted-foreground">{me.merchantName}</p>
          <h1 className="text-2xl font-extrabold">Olá, {me.displayName}</h1>
          <div className="mt-4 flex items-center gap-2">
            <span
              className={`inline-block h-3 w-3 rounded-full ${
                status === "ONLINE_AVAILABLE"
                  ? "bg-success"
                  : status === "BUSY"
                    ? "bg-warning"
                    : "bg-muted-foreground"
              }`}
              aria-hidden
            />
            <span className="font-semibold">
              {status === "ONLINE_AVAILABLE"
                ? "Disponível"
                : status === "BUSY"
                  ? "Em atendimento"
                  : status === "PAUSED"
                    ? "Em pausa"
                    : "Indisponível"}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <button
              type="button"
              className="btn-base btn-primary"
              onClick={() => void setStatus("ONLINE_AVAILABLE")}
            >
              DISPONÍVEL
            </button>
            <button type="button" className="btn-base btn-secondary" onClick={() => void setStatus("PAUSED")}>
              PAUSA
            </button>
            <button type="button" className="btn-base btn-secondary" onClick={() => void setStatus("OFFLINE")}>
              SAIR
            </button>
          </div>
        </header>

        {error ? (
          <p className="rounded-2xl bg-destructive/10 p-4 text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <section className="card-soft p-5">
          <h2 className="text-base font-semibold text-muted-foreground">Fila</h2>
          <p className="mt-1 text-3xl font-extrabold tabular-nums">{queue?.waiting ?? 0}</p>
          <p className="text-sm text-muted-foreground">visitantes aguardando neste estabelecimento</p>

          {offer ? (
            <div className="mt-5 rounded-2xl border border-primary bg-primary/5 p-4">
              <p className="font-bold">Novo visitante</p>
              <p className="mt-1 text-muted-foreground">
                Idioma: {getLanguage(offer.visitor_language).flag} {getLanguage(offer.visitor_language).label}
                {queue?.locationName ? ` · ${queue.locationName}` : ""}
              </p>
              <div className="mt-4 grid gap-2">
                <button
                  type="button"
                  className="btn-base btn-primary w-full"
                  disabled={busy}
                  onClick={() => void onAccept(offer.id)}
                >
                  ACEITAR ATENDIMENTO
                </button>
                <button
                  type="button"
                  className="btn-base btn-secondary w-full"
                  disabled={busy}
                  onClick={async () => {
                    await decline({ data: { requestId: offer.id } });
                    await qc.invalidateQueries({ queryKey: ["attendant-queue"] });
                  }}
                >
                  PASSAR PARA OUTRO
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-5 text-sm text-muted-foreground">
              {status === "ONLINE_AVAILABLE"
                ? "Nenhuma chamada no momento. Deixe esta tela aberta."
                : "Fique disponível para receber chamadas."}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
