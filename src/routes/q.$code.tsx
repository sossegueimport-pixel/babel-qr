import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicQrTarget } from "@/lib/qrcodes.functions";
import { requestSupport, pollSupportRequest, cancelSupportRequest } from "@/lib/support.functions";
import { TranslationSession } from "@/components/TranslationSession";
import { LANGUAGES, getLanguage } from "@/lib/languages";
import { InstallButton } from "@/components/pwa/InstallPwa";

export const Route = createFileRoute("/q/$code")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Atendimento em seu idioma — TouristTalk" },
      {
        name: "description",
        content:
          "Escaneou o QR Code? Escolha seu idioma e fale em tempo real com um atendente do estabelecimento.",
      },
      { property: "og:title", content: "Atendimento em seu idioma — TouristTalk" },
      {
        property: "og:description",
        content:
          "Tradução de voz em tempo real, sem cadastro, sem instalar aplicativo e sem custo para o visitante.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QrLandingPage,
});

/** Sugestão inicial a partir do idioma do dispositivo — o visitante confirma. */
function detectLanguage(available: string[]): string {
  if (typeof navigator === "undefined") return available[0] ?? "en-US";
  const prefs = [...(navigator.languages ?? []), navigator.language].filter(Boolean);
  for (const pref of prefs) {
    const exact = available.find((c) => c.toLowerCase() === pref.toLowerCase());
    if (exact) return exact;
    const partial = available.find((c) => c.slice(0, 2) === pref.slice(0, 2));
    if (partial) return partial;
  }
  return available[0] ?? "en-US";
}

type Ticket = { requestId: string; visitorToken: string; merchantLanguage: string };

function QrLandingPage() {
  const { code } = Route.useParams();
  const ask = useServerFn(requestSupport);
  const poll = useServerFn(pollSupportRequest);
  const drop = useServerFn(cancelSupportRequest);

  const [choosing, setChoosing] = useState(false);
  const [language, setLanguage] = useState<string | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [status, setStatus] = useState<string>("idle");
  const [position, setPosition] = useState<number>(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [query, setQuery] = useState("");
  const ticketRef = useRef<Ticket | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["qr", code],
    queryFn: () => getPublicQrTarget({ data: { code } }),
  });

  // O visitante pode falar qualquer idioma habilitado; os idiomas indicados
  // pelo estabelecimento aparecem primeiro na lista.
  const available = useMemo(() => {
    const preferred = (data?.merchant.availableLanguages ?? []).filter((c: string) =>
      LANGUAGES.some((l) => l.code === c && l.enabled),
    );
    const rest = LANGUAGES.filter((l) => l.enabled && !preferred.includes(l.code)).map(
      (l) => l.code,
    );
    return [...preferred, ...rest];
  }, [data]);

  const suggested = language ?? (available.length ? detectLanguage(available) : null);

  // Polling curto: nada de estado em memória no servidor.
  useEffect(() => {
    if (!ticket || sessionId) return;
    let alive = true;
    const id = setInterval(async () => {
      try {
        const res = await poll({
          data: { requestId: ticket.requestId, visitorToken: ticket.visitorToken },
        });
        if (!alive) return;
        setStatus(res.status);
        setPosition(res.position);
        if (res.sessionId) setSessionId(res.sessionId);
        if (["EXPIRED", "CANCELLED", "COMPLETED"].includes(res.status)) setTicket(null);
      } catch {
        /* silencioso: tentamos novamente no próximo ciclo */
      }
    }, 3000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [ticket, sessionId, poll]);

  useEffect(() => {
    ticketRef.current = ticket;
  }, [ticket]);

  useEffect(
    () => () => {
      const t = ticketRef.current;
      if (t) void drop({ data: { requestId: t.requestId, visitorToken: t.visitorToken } });
    },
    [drop],
  );

  async function requestAttendance(lang: string) {
    setError(null);
    setPending(true);
    try {
      const res = await ask({ data: { code, language: lang } });
      setTicket({
        requestId: res.requestId,
        visitorToken: res.visitorToken,
        merchantLanguage: res.merchantLanguage,
      });
      setPosition(res.position);
      setStatus("WAITING");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível solicitar atendimento agora.");
    } finally {
      setPending(false);
    }
  }

  async function cancel() {
    const t = ticket;
    setTicket(null);
    setStatus("CANCELLED");
    if (t) await drop({ data: { requestId: t.requestId, visitorToken: t.visitorToken } });
  }

  if (isLoading) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Carregando…</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
        <div className="card-soft max-w-sm p-6 text-center">
          <h1 className="text-2xl font-bold">Atendimento indisponível</h1>
          <p className="mt-2 text-muted-foreground">
            Este atendimento está temporariamente indisponível. Peça ajuda ao estabelecimento.
          </p>
          <Link to="/" className="btn-base btn-secondary mt-5 w-full">
            Ir para o início
          </Link>
        </div>
      </main>
    );
  }

  // Só depois do aceite pedimos microfone e iniciamos a tradução.
  if (sessionId && suggested) {
    return (
      <main className="surface-gradient min-h-screen px-5 py-8">
        <div className="mx-auto max-w-md">
          <p className="mb-4 text-center text-sm font-semibold text-muted-foreground">
            Você está conectado com a equipe de {data.merchant.name}.
          </p>
          <TranslationSession
            merchantSlug={data.merchant.slug}
            sourceLanguage={suggested}
            targetLanguage={ticket?.merchantLanguage ?? data.merchant.nativeLanguage}
            existingSessionId={sessionId}
            roomKey={`session:${sessionId}`}
            role="guest"
            onEnded={() => {
              setSessionId(null);
              setTicket(null);
              setStatus("COMPLETED");
            }}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
        <div className="card-soft p-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Você está entrando em contato com
          </p>
          <h1 className="mt-2 text-3xl font-extrabold">{data.merchant.name}</h1>
          {data.point ? <p className="mt-1 text-lg font-semibold">{data.point}</p> : null}
          <p className="mt-2 text-muted-foreground">{data.headline}</p>

          {error ? (
            <p className="mt-4 rounded-2xl bg-destructive/10 p-4 text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          {ticket ? (
            <div className="mt-6 grid gap-3">
              <div className="rounded-2xl bg-secondary p-5">
                <p className="text-lg font-bold">Conectando você a um atendente…</p>
                <p className="mt-1 text-muted-foreground">
                  Posição na fila: <strong className="text-foreground">{position}</strong>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Assim que alguém da equipe aceitar, a conversa traduzida começa automaticamente.
                </p>
              </div>
              <button
                type="button"
                className="btn-base btn-secondary w-full"
                onClick={() => void cancel()}
              >
                CANCELAR SOLICITAÇÃO
              </button>
            </div>
          ) : suggested ? (
            <div className="mt-6 grid gap-3">
              {status === "EXPIRED" ? (
                <p className="rounded-2xl bg-warning/10 p-4 text-sm">
                  Nossa equipe está ocupada no momento. Você pode aguardar ou tentar novamente.
                </p>
              ) : null}
              {status === "COMPLETED" ? (
                <p className="rounded-2xl bg-secondary p-4 text-sm">
                  Atendimento encerrado. Obrigado!
                </p>
              ) : null}

              {!choosing ? (
                <>
                  <p className="text-lg font-bold">
                    {getLanguage(suggested).flag} {getLanguage(suggested).label}
                  </p>
                  <button
                    type="button"
                    className="btn-base btn-primary w-full"
                    disabled={pending}
                    onClick={() => void requestAttendance(suggested)}
                  >
                    {pending
                      ? "SOLICITANDO…"
                      : `FALAR EM ${getLanguage(suggested).label.toUpperCase()}`}
                  </button>
                  <button
                    type="button"
                    className="btn-base btn-secondary w-full"
                    onClick={() => setChoosing(true)}
                  >
                    ESCOLHER OUTRO IDIOMA
                  </button>
                </>
              ) : (
                <div className="grid gap-2">
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search / Buscar / 搜索…"
                    aria-label="Buscar idioma"
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-base"
                  />
                  <div className="grid max-h-[55vh] gap-2 overflow-y-auto">
                  {available
                    .filter((c: string) => {
                      const q = query.trim().toLowerCase();
                      if (!q) return true;
                      const l = getLanguage(c);
                      return `${l.label} ${l.nativeLabel} ${l.code}`.toLowerCase().includes(q);
                    })
                    .map((c: string) => (
                    <button
                      key={c}
                      type="button"
                      className="btn-base btn-secondary w-full"
                      onClick={() => {
                        setLanguage(c);
                        setChoosing(false);
                        void requestAttendance(c);
                      }}
                    >
                      {getLanguage(c).flag} {getLanguage(c).nativeLabel}
                      {getLanguage(c).nativeLabel !== getLanguage(c).label ? ` · ${getLanguage(c).label}` : ""}
                    </button>
                  ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-6 text-muted-foreground">Nenhum idioma disponível neste ponto.</p>
          )}

          {status === "COMPLETED" ? (
            <div className="card-soft mt-6 grid gap-2 p-4 text-left">
              <p className="text-sm font-semibold">Quer o TouristTalk sempre à mão?</p>
              <p className="text-xs text-muted-foreground">
                Opcional: instale o app no seu celular para reabrir conversas em outros
                estabelecimentos com um toque.
              </p>
              <InstallButton surface="visitor_after_session" label="INSTALAR O APP" />
            </div>
          ) : null}

          <p className="mt-6 text-xs text-muted-foreground">
            Sem cadastro, sem cartão e sem instalar aplicativo. Você não paga nada — quem contrata é
            o estabelecimento. Nada da conversa é gravado.
          </p>
        </div>
      </div>
    </main>
  );
}
