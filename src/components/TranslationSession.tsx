import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ConnectionStatus } from "./ConnectionStatus";
import { getLanguage } from "@/lib/languages";
import { createSession, endSession, heartbeatSession } from "@/lib/sessions.functions";
import { getAzureToken, getDemoAzureToken } from "@/lib/azure.functions";
import type { ConnectionState, TranscriptLine } from "@/types/translation";
import type { InterpreterSession } from "@/lib/interpreter";
import type { LobbyChannel, PeerChannel, PeerRole } from "@/lib/peer";

function fmt(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type Line = TranscriptLine & { mine: boolean };

export function TranslationSession({
  merchantSlug,
  sourceLanguage,
  targetLanguage,
  demoCode = null,
  demoToken = null,
  existingSessionId = null,
  roomKey = null,
  role = "host",
  onEnded,
}: {
  merchantSlug: string | null;
  /** Idioma de quem usa ESTE aparelho. */
  sourceLanguage: string;
  /** Idioma da pessoa do outro aparelho. */
  targetLanguage: string;
  demoCode?: string | null;
  demoToken?: string | null;
  /** Sessão já criada pelo despacho (atendente aceitou) — não criar outra. */
  existingSessionId?: string | null;
  /** Chave da conversa compartilhada pelos dois aparelhos. */
  roomKey?: string | null;
  role?: PeerRole;
  onEnded?: () => void;
}) {
  const create = useServerFn(createSession);
  const token = useServerFn(getAzureToken);
  const demoTokenFn = useServerFn(getDemoAzureToken);
  const beat = useServerFn(heartbeatSession);
  const finish = useServerFn(endSession);

  const [state, setState] = useState<ConnectionState>("idle");
  const [micDenied, setMicDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [finalSeconds, setFinalSeconds] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [partial, setPartial] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [peerOnline, setPeerOnline] = useState(false);
  const [peerCalling, setPeerCalling] = useState(false);

  const sessionIdRef = useRef<string | null>(null);
  const interpreterRef = useRef<InterpreterSession | null>(null);
  const peerRef = useRef<PeerChannel | null>(null);
  const lobbyRef = useRef<LobbyChannel | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const teardown = useCallback(
    async (reason: "user" | "timeout" | "peer") => {
      const id = sessionIdRef.current;
      sessionIdRef.current = null;
      if (reason !== "peer") peerRef.current?.send({ type: "end" });
      try {
        await interpreterRef.current?.stop();
      } catch {
        /* ignora */
      }
      interpreterRef.current = null;
      try {
        await peerRef.current?.leave();
      } catch {
        /* ignora */
      }
      peerRef.current = null;
      setPeerOnline(false);
      lobbyRef.current?.setCalling(false);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (id) {
        try {
          const res = await finish({ data: { sessionId: id, demoCode, demoToken } });
          setFinalSeconds(res.durationSeconds);
        } catch {
          setFinalSeconds(elapsed);
        }
      }
      setTimedOut(reason === "timeout");
      setState("ended");
      onEnded?.();
    },
    [finish, elapsed, onEnded, demoCode, demoToken],
  );

  const teardownRef = useRef(teardown);
  teardownRef.current = teardown;

  useEffect(() => {
    const onHide = () => {
      if (sessionIdRef.current) void teardownRef.current("user");
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      if (sessionIdRef.current) void teardownRef.current("user");
    };
  }, []);

  // Cronômetro + heartbeat (o backend também tem timeout próprio).
  useEffect(() => {
    if (state !== "connected" && state !== "connecting" && state !== "reconnecting") return;
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    const hb = setInterval(async () => {
      const id = sessionIdRef.current;
      if (!id) return;
      try {
          const res = await beat({ data: { sessionId: id, demoCode, demoToken } });
        if (!res.active) {
          await teardown(res.reason === "timeout" ? "timeout" : "user");
        }
      } catch {
        /* silencioso */
      }
    }, 15000);
    return () => {
      clearInterval(tick);
      clearInterval(hb);
    };
  }, [state, beat, teardown, demoCode, demoToken]);

  // Sala de espera: avisa o outro aparelho que existe uma chamada aguardando.
  const lobbyKey = roomKey ?? demoCode ?? null;
  useEffect(() => {
    if (!lobbyKey) return;
    let channel: LobbyChannel | null = null;
    let alive = true;
    void (async () => {
      const { connectLobby } = await import("@/lib/peer");
      if (!alive) return;
      channel = connectLobby(lobbyKey, role, setPeerCalling);
      lobbyRef.current = channel;
    })();
    return () => {
      alive = false;
      lobbyRef.current = null;
      void channel?.leave();
    };
  }, [lobbyKey, role]);

  async function start() {
    setError(null);
    setMicDenied(false);
    setFinalSeconds(null);
    setTimedOut(false);
    setLines([]);
    setElapsed(0);
    setState("requesting-mic");
    lobbyRef.current?.setCalling(true);

    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      setMicDenied(true);
      setState("idle");
      return;
    }

    setState("connecting");
    try {
      const sessionId =
        existingSessionId ??
        (
          await create({
            data: { merchantSlug, targetLanguage, sourceLanguage, demoCode, demoToken },
          })
        ).sessionId;

      sessionIdRef.current = sessionId;

      // Demonstração pública não tem conta: o token vem pelo caminho de demo,
      // que prova posse pelo par código+token da sala.
      const auth =
        demoCode && demoToken
          ? await demoTokenFn({ data: { sessionId, demoCode, demoToken } })
          : await token({ data: { sessionId } });

      const { startInterpreter } = await import("@/lib/interpreter");
      const interpreter = await startInterpreter({
        token: auth.token,
        region: auth.region,
        myLanguage: sourceLanguage,
        peerLanguage: targetLanguage,
        onStatus: (s) => setState(s as ConnectionState),
        onPartial: setPartial,
        onSpeakingChange: setSpeaking,
        onLine: (line) => {
          setLines((prev) => [...prev.slice(-20), { id: crypto.randomUUID(), ...line, mine: true }]);
          peerRef.current?.send({ type: "line", ...line });
        },
        onError: (msg) => setError(msg),
      });
      interpreterRef.current = interpreter;

      // Canal entre os dois aparelhos: o que eu falo é ouvido do outro lado.
      const key = roomKey ?? demoCode ?? sessionId;
      const { connectPeer } = await import("@/lib/peer");
      peerRef.current = connectPeer(key, role, {
        onPeerPresence: setPeerOnline,
        onMessage: (msg) => {
          if (msg.type === "end") {
            void teardown("peer");
            return;
          }
          if (msg.type !== "line") return;
          setLines((prev) => [
            ...prev.slice(-20),
            {
              id: crypto.randomUUID(),
              fromLanguage: msg.fromLanguage,
              toLanguage: msg.toLanguage,
              original: msg.original,
              translated: msg.translated,
              mine: false,
            },
          ]);
          interpreterRef.current?.speak(msg.toLanguage, msg.translated);
        },
      });
      peerRef.current.send({ type: "ready" });

      setState("connected");
    } catch (e) {
      const msg =
        e instanceof Error && e.message.length < 160
          ? e.message
          : "Não foi possível iniciar a tradução neste momento. Tente novamente.";
      setError(msg);
      setState("error");
      lobbyRef.current?.setCalling(false);
      const id = sessionIdRef.current;
      sessionIdRef.current = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (id) {
        try {
          await finish({ data: { sessionId: id, demoCode, demoToken } });
        } catch {
          /* ignora */
        }
      }
    }
  }

  const running = state === "connected" || state === "connecting" || state === "reconnecting";
  const src = getLanguage(sourceLanguage);
  const dst = getLanguage(targetLanguage);

  return (
    <section className="grid gap-5">
      <div className="card-soft p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="text-lg font-semibold">
            <span aria-hidden>{src.flag}</span> Você fala {src.label}
            <span className="mx-2 text-muted-foreground">↔</span>
            <span aria-hidden>{dst.flag}</span> {dst.label}
          </div>
          <div className="font-display text-2xl tabular-nums">{fmt(elapsed)}</div>
        </div>

        <div className="mt-4">
          <ConnectionStatus state={state} micActive={running} audioActive={speaking} />
        </div>

        {running ? (
          <p
            className={`mt-3 rounded-2xl p-3 text-sm font-semibold ${
              peerOnline ? "bg-success/10 text-foreground" : "bg-warning/10 text-foreground"
            }`}
          >
            {peerOnline
              ? "✅ A outra pessoa está conectada. Fale normalmente — ela ouve traduzido no aparelho dela."
              : "⏳ Aguardando a outra pessoa tocar em INICIAR CONVERSA no aparelho dela."}
          </p>
        ) : null}

        {!running && peerCalling ? (
          <div className="mt-4 rounded-2xl border border-primary bg-primary/10 p-4">
            <p className="font-semibold">📞 Chamada aguardando</p>
            <p className="text-sm text-muted-foreground">
              A outra pessoa já iniciou a conversa e está esperando você entrar.
            </p>
            <button type="button" onClick={start} className="btn-base btn-primary mt-3 w-full text-lg">
              ✅ ATENDER AGORA
            </button>
          </div>
        ) : null}

        {micDenied ? (
          <div className="mt-4 rounded-2xl border border-warning bg-warning/10 p-4">
            <p className="font-semibold">Precisamos acessar seu microfone para realizar a tradução.</p>
            <button type="button" onClick={start} className="btn-base btn-primary mt-3 w-full">
              PERMITIR MICROFONE
            </button>
          </div>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-2xl bg-destructive/10 p-4 text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        {timedOut ? (
          <div className="mt-4 rounded-2xl bg-secondary p-4">
            <p className="font-semibold">Esta sessão de teste terminou.</p>
            <p className="text-muted-foreground">Obrigado por testar a tradução.</p>
          </div>
        ) : null}

        {finalSeconds !== null ? (
          <p className="mt-4 text-muted-foreground">
            Tempo utilizado: <strong className="text-foreground">{fmt(finalSeconds)}</strong>
          </p>
        ) : null}

        <div className="mt-5 grid gap-3">
          {!running ? (
            <button type="button" onClick={start} className="btn-base btn-primary w-full text-lg">
              🎤 INICIAR CONVERSA
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void teardown("user")}
              className="btn-base btn-danger w-full text-lg"
            >
              ■ ENCERRAR CONVERSA
            </button>
          )}
        </div>

        <p className="mt-4 text-sm text-muted-foreground">
          Cada pessoa usa o próprio aparelho. Para melhor qualidade, use fone de ouvido: dois
          aparelhos próximos em alto-falante podem causar realimentação acústica.
        </p>
      </div>

      {running || lines.length ? (
        <div className="card-soft p-5">
          <h2 className="mb-3 text-base font-semibold text-muted-foreground">Conversa</h2>
          {partial ? <p className="mb-3 italic text-muted-foreground">{partial}…</p> : null}
          <ul className="grid gap-3">
            {lines
              .slice()
              .reverse()
              .map((l) => (
                <li
                  key={l.id}
                  className={`rounded-2xl p-3 ${l.mine ? "bg-secondary" : "bg-primary/10"}`}
                >
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    {l.mine ? "Você" : "A outra pessoa"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {getLanguage(l.fromLanguage).flag} {l.original}
                  </p>
                  <p className="text-lg font-semibold">
                    {getLanguage(l.toLanguage).flag} {l.translated}
                  </p>
                </li>
              ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Nada é gravado: áudio e transcrições não são armazenados.
          </p>
        </div>
      ) : null}
    </section>
  );
}
