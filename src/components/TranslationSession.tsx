/**
 * TranslationSession — única tela de conversa do produto (demo, turista QR,
 * atendente). Toda a coordenação de chamada/turno/estado vem de
 * useConversation (máquina pura + servidor autoritativo + espelho realtime).
 * Este componente só orquestra mídia (mic + interpretador Azure) e renderiza.
 *
 * Regras de UX (critérios de aceite):
 * - um botão, uma ação por estado (FALAR → PARAR → TRADUZINDO → REPRODUZINDO → AGUARDE);
 * - "SUA VEZ" é inequívoco;
 * - encerramento nunca é ambíguo (quem encerrou é sempre nomeado);
 * - toda tela explica o próximo passo;
 * - reconnect recupera a conversa, não só a conexão.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getLanguage } from "@/lib/languages";
import { createSession, endSession, heartbeatSession } from "@/lib/sessions.functions";
import { getAzureToken, getDemoAzureToken } from "@/lib/azure.functions";
import type { TranscriptLine } from "@/types/translation";
import type { InterpreterSession } from "@/lib/interpreter";
import type { PeerRole } from "@/lib/peer";
import { useConversation } from "@/lib/core/conversation/useConversation";
import { TERMINAL_STATES, type MicState } from "@/lib/core/conversation/machine";
import { getStrings, toInterfaceLanguage, type ConversationStrings } from "@/lib/core/conversation/strings";

function fmt(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Uma fala na tela. `status` é só linguagem de interface sobre marcos
 * técnicos honestos (confirmado no servidor); nunca afirma que a pessoa ouviu.
 */
type Line = TranscriptLine & { mine: boolean; status?: "sending" | "sent" | undefined };

function peerNameOf(
  s: ConversationStrings,
  conv: { youAre: "tourist" | "merchant"; merchantName: string | null; attendantName: string | null },
) {
  if (conv.youAre === "tourist") {
    return conv.attendantName ?? conv.merchantName ?? s.merchant;
  }
  return s.tourist;
}

export function TranslationSession({
  merchantSlug,
  sourceLanguage,
  targetLanguage,
  demoCode = null,
  demoToken = null,
  existingSessionId = null,
  roomKey = null,
  role = "host",
  interfaceLanguage = null,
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
  /** Idioma da interface (botões e avisos). Fallback: idioma do aparelho. */
  interfaceLanguage?: string | null;
  onEnded?: () => void;
}) {
  const S = getStrings(toInterfaceLanguage(interfaceLanguage ?? sourceLanguage));
  const create = useServerFn(createSession);
  const token = useServerFn(getAzureToken);
  const demoTokenFn = useServerFn(getDemoAzureToken);
  const beat = useServerFn(heartbeatSession);
  const finish = useServerFn(endSession);

  const [sessionId, setSessionId] = useState<string | null>(existingSessionId);
  const sessionIdRef = useRef<string | null>(existingSessionId);
  const [mediaReady, setMediaReady] = useState(false);
  const [mic, setMic] = useState<MicState>("UNKNOWN");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [finalSeconds, setFinalSeconds] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [mediaStarting, setMediaStarting] = useState(false);
  // Som bloqueado pelo navegador: é um aviso, nunca um estado da conversa.
  const [soundBlocked, setSoundBlocked] = useState(false);

  const interpreterRef = useRef<InterpreterSession | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const conv = useConversation({
    roomKey: roomKey ?? demoCode ?? sessionId,
    role,
    sessionId,
    demoCode,
    demoToken,
    // Só chega aqui o que o servidor já confirmou, na ordem dele e uma
    // única vez — venha pelo tempo real ou pela recuperação.
    onUtterance: (u) => {
      setLines((prev) => {
        const known = prev.find((l) => l.id === u.utteranceId);
        if (known) {
          return prev.map((l) => (l.id === u.utteranceId ? { ...l, status: "sent" as const } : l));
        }
        return [
          ...prev.slice(-20),
          {
            id: u.utteranceId,
            fromLanguage: u.fromLanguage,
            toLanguage: u.toLanguage,
            original: u.original,
            translated: u.translated,
            mine: u.mine,
            status: u.mine ? ("sent" as const) : undefined,
          },
        ];
      });
      if (!u.mine) {
        // A outra pessoa já pode responder assim que a fala foi entregue:
        // um problema de som nunca trava a conversa.
        interpreterRef.current?.speak(u.toLanguage, u.translated, u.utteranceId);
        convRef.current?.sendTurn("NONE", role === "host" ? "guest" : "host");
      }
      convRef.current?.notifyActivity();
    },
  });
  const convRef = useRef<typeof conv | null>(null);
  convRef.current = conv;

  const peerName = peerNameOf(S, conv);
  const meLabel = conv.youAre === "tourist" ? S.tourist : S.merchant;

  // ---------- Mídia (mic + interpretador) ----------

  const stopMedia = useCallback(async () => {
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    setListening(false);
    try {
      await interpreterRef.current?.stop();
    } catch {
      /* ignora */
    }
    interpreterRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMediaReady(false);
    const id = sessionIdRef.current;
    sessionIdRef.current = null;
    setSessionId(null);
    if (id) {
      try {
        const res = await finish({ data: { sessionId: id, demoCode, demoToken } });
        setFinalSeconds(res.durationSeconds);
      } catch {
        /* mantém cronômetro local */
      }
    }
  }, [finish, demoCode, demoToken]);

  const stopMediaRef = useRef(stopMedia);
  stopMediaRef.current = stopMedia;

  const startMedia = useCallback(async (): Promise<boolean> => {
    if (interpreterRef.current || mediaStarting) return true;
    setMediaStarting(true);
    setError(null);
    try {
      setMic("PERMISSION_REQUIRED");
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      setMic("GRANTED");

      const sid =
        sessionIdRef.current ??
        (
          await create({
            data: { merchantSlug, targetLanguage, sourceLanguage, demoCode, demoToken },
          })
        ).sessionId;
      sessionIdRef.current = sid;
      setSessionId(sid);

      // Demonstração pública não tem conta: token pelo caminho de demo,
      // que prova posse pelo par código+token da sala.
      const auth =
        demoCode && demoToken
          ? await demoTokenFn({ data: { sessionId: sid, demoCode, demoToken } })
          : await token({ data: { sessionId: sid } });

      const { startInterpreter } = await import("@/lib/interpreter");
      const interpreter = await startInterpreter({
        token: auth.token,
        region: auth.region,
        myLanguage: sourceLanguage,
        peerLanguage: targetLanguage,
        // Um único microfone por conversa: reaproveita a permissão já dada.
        stream: streamRef.current,
        onStatus: (s) => {
          if (s === "error") setError(S.translating);
        },
        onPartial: setPartial,
        onSpeakingChange: (speakingNow) => {
          // Este aparelho está REPRODUZINDO a fala do outro: o turno passa a
          // ser meu ao final da reprodução.
          if (speakingNow) convRef.current?.sendTurn("PLAYING", role);
          else convRef.current?.sendTurn("NONE", role);
        },
        onPlaybackBlocked: setSoundBlocked,
        onPlaybackStarted: (id) => convRef.current?.markPlaybackStarted(id),
        onLine: (line) => {
          // Aparece como "Enviando…" e só vira "Enviada" quando o servidor
          // confirma. A outra ponta nunca vê nada antes disso.
          const utteranceId = crypto.randomUUID();
          setLines((prev) => [
            ...prev.slice(-20),
            { id: utteranceId, ...line, mine: true, status: "sending" as const },
          ]);
          void convRef.current
            ?.sendUtterance({ utteranceId, ...line })
            .then(() =>
              setLines((prev) =>
                prev.map((l) => (l.id === utteranceId ? { ...l, status: "sent" as const } : l)),
              ),
            )
            .catch(() => setError(S.translating));
        },
        onError: (msg) => setError(msg),
      });
      interpreterRef.current = interpreter;
      setMediaReady(true);
      convRef.current?.notifyActivity();
      return true;
    } catch (e) {
      if (e instanceof DOMException) {
        if (e.name === "NotAllowedError" || e.name === "SecurityError") setMic("DENIED");
        else if (e.name === "NotFoundError" || e.name === "OverconstrainedError") setMic("UNAVAILABLE");
        else if (e.name === "NotReadableError" || e.name === "AbortError") setMic("IN_USE");
        else setMic("UNAVAILABLE");
      } else {
        setError(
          e instanceof Error && e.message.length < 160
            ? e.message
            : "Não foi possível iniciar a tradução neste momento. Tente novamente.",
        );
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      return false;
    } finally {
      setMediaStarting(false);
    }
  }, [mediaStarting, create, token, demoTokenFn, merchantSlug, targetLanguage, sourceLanguage, demoCode, demoToken, role, S]);

  // ---------- Orquestração da máquina de estados ----------

  // Quem chamou: quando o outro lado aceita, sobe a mídia e confirma ACTIVE.
  useEffect(() => {
    if (conv.state !== "ACCEPTED" || !conv.isCaller) return;
    void (async () => {
      const ok = await startMedia();
      if (ok) await conv.activate();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conv.state, conv.isCaller]);

  // Encerramento terminal: derruba a mídia uma única vez.
  const tornDownRef = useRef(false);
  useEffect(() => {
    if (!TERMINAL_STATES.includes(conv.state)) {
      tornDownRef.current = false;
      return;
    }
    if (tornDownRef.current) return;
    tornDownRef.current = true;
    void stopMediaRef.current();
  }, [conv.state]);

  // Saída abrupta: encerra do nosso lado (o servidor aplica timeout do outro).
  useEffect(() => {
    const onHide = () => {
      if (sessionIdRef.current && !TERMINAL_STATES.includes(convRef.current?.state ?? "IDLE")) {
        void convRef.current?.end().catch(() => undefined);
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, []);

  // Cronômetro + heartbeat (o backend também tem timeout próprio).
  useEffect(() => {
    if (conv.state !== "ACTIVE" && conv.state !== "ACCEPTED") return;
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    const hb = setInterval(async () => {
      const id = sessionIdRef.current;
      if (!id) return;
      try {
        const res = await beat({ data: { sessionId: id, demoCode, demoToken } });
        if (!res.active) {
          // Limite de duração do plano/demo: encerra na mesma máquina.
          await convRef.current?.end().catch(() => undefined);
        }
      } catch {
        /* silencioso */
      }
    }, 15000);
    return () => {
      clearInterval(tick);
      clearInterval(hb);
    };
  }, [conv.state, beat, demoCode, demoToken]);

  // ---------- Ações da tela ----------

  async function onStartCall() {
    setError(null);
    setFinalSeconds(null);
    setLines([]);
    setElapsed(0);
    try {
      // Garante a sessão antes de sinalizar (a sala por sessão exige ownership).
      if (!sessionIdRef.current && !demoCode) {
        const sid = (
          await create({
            data: { merchantSlug, targetLanguage, sourceLanguage, demoCode, demoToken },
          })
        ).sessionId;
        sessionIdRef.current = sid;
        setSessionId(sid);
      }
      await conv.call();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível iniciar a chamada.");
    }
  }

  async function onAccept() {
    setError(null);
    try {
      await conv.accept();
      // Aceitar estabelece a conversa antes da mídia. ACTIVE não promete
      // microfone/Azure; falha de mídia não pode desfazer o aceite bilateral.
      await conv.activate();
      await startMedia();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível atender a chamada.");
    }
  }

  function onSpeakStart() {
    if (!mediaReady) return;
    setListening(true);
    // Um toque do usuário é a melhor hora para liberar o som do aparelho.
    void interpreterRef.current?.unlockAudio();
    interpreterRef.current?.startTurn();
    conv.sendTurn("USER_SPEAKING", role);
  }

  function onSpeakStop() {
    setListening(false);
    conv.sendTurn("PROCESSING", role);
    // Sem espera fixa: aguardamos o reconhecimento final REAL da frase.
    void interpreterRef.current?.finishTurn().then(() => {
      // Se nada foi reconhecido, o turno continua meu.
      convRef.current?.sendTurn("NONE", role);
    });
  }

  async function onEnd() {
    try {
      await conv.end();
    } catch {
      /* estado terminal chega pelo resync */
    }
  }

  // ---------- Derivações de exibição ----------

  const src = getLanguage(sourceLanguage);
  const dst = getLanguage(targetLanguage);
  const state = conv.state;
  const terminal = TERMINAL_STATES.includes(state);
  const isMyTurn = state === "ACTIVE" && conv.turn.phase === "NONE" && conv.turn.holderRole === role;
  const peerSpeaking =
    state === "ACTIVE" &&
    (conv.turn.phase === "USER_SPEAKING" || conv.turn.phase === "PROCESSING") &&
    conv.turn.holderRole !== role;
  const peerPlaying = state === "ACTIVE" && conv.turn.phase === "PLAYING" && conv.turn.holderRole !== role;

  function endedText(): string {
    switch (conv.endReason) {
      case "ended_by_caller":
        return conv.isCaller ? S.endedByMe : S.endedByPeer(peerName);
      case "ended_by_callee":
        return conv.isCaller ? S.endedByPeer(peerName) : S.endedByMe;
      case "rejected":
        return S.rejectedByPeer(peerName);
      case "canceled":
        return conv.isCaller ? S.canceledByMe : S.canceledByPeer(peerName);
      case "timeout":
        return S.timeoutEnded;
      case "disconnected":
        return S.connectionEnded;
      default:
        return S.timeoutEnded;
    }
  }

  const micText: Record<MicState, string | null> = {
    UNKNOWN: null,
    PERMISSION_REQUIRED: S.micPermissionNeeded,
    GRANTED: null,
    DENIED: S.micDenied,
    UNAVAILABLE: S.micUnavailable,
    IN_USE: S.micInUse,
  };

  return (
    <section className="grid gap-5">
      <div className="card-soft p-5">
        {/* Quem é quem + cronômetro */}
        <div className="flex items-center justify-between gap-4">
          <div className="text-lg font-semibold">
            <span aria-hidden>{src.flag}</span> {S.you}: {meLabel} · {src.label}
            <span className="mx-2 text-muted-foreground">↔</span>
            <span aria-hidden>{dst.flag}</span> {peerName}
          </div>
          {state === "ACTIVE" || state === "ACCEPTED" ? (
            <div className="font-display text-2xl tabular-nums">{fmt(elapsed)}</div>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{S.talkingWith(peerName)}</p>
        {conv.attendantName && conv.youAre === "tourist" ? (
          <p className="text-sm text-muted-foreground">🎧 {S.attendantServing(conv.attendantName)}</p>
        ) : null}

        {/* Conexão: 🟢 / 🟡 / 🔴, sempre com o que acontece em seguida */}
        <div
          className={`mt-3 rounded-2xl p-3 text-sm font-semibold ${
            conv.connection === "online"
              ? "bg-success/10 text-foreground"
              : conv.connection === "reconnecting"
                ? "bg-warning/10 text-foreground"
                : "bg-destructive/10 text-foreground"
          }`}
          role="status"
        >
          {conv.connection === "online"
            ? `🟢 ${S.connected}${conv.peerPresent ? ` — ${S.peerConnected(peerName)}` : ""}`
            : conv.connection === "reconnecting"
              ? `🟡 ${S.reconnecting}`
              : `🔴 ${S.connectionLost}`}
        </div>

        {/* IDLE: presença no ponto. Estar conectado não é estar chamando. */}
        {state === "IDLE" ? (
          <div className="mt-5 grid gap-3">
            <div className="rounded-2xl bg-secondary p-4 text-center" role="status">
              <p className="text-lg font-semibold">🟢 {S.youAreConnected}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {conv.point.counterpartAvailable
                  ? conv.youAre === "tourist"
                    ? S.attendantAvailable
                    : S.counterpartConnected
                  : conv.point.counterpartPresent
                    ? S.waitingAvailable
                    : S.waitingCounterpart}
              </p>
            </div>

            {/* O botão só existe quando o servidor confirma contraponta elegível. */}
            {conv.point.canStartCall ? (
              <button
                type="button"
                onClick={() => void onStartCall()}
                className="btn-base btn-primary w-full text-lg"
              >
                📞 {S.startCall}
              </button>
            ) : (
              <button type="button" disabled className="btn-base w-full bg-secondary text-lg text-muted-foreground">
                ⏳ {conv.point.counterpartPresent ? S.waitingAvailable : S.waitingCounterpart}
              </button>
            )}

            {conv.notice ? (
              <p className="text-center text-sm font-semibold text-warning" role="alert">
                ⚠️ {conv.notice === "no_availability" ? S.waitingAvailable : S.waitingCounterpart}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Buscando destinatário: ainda não há ninguém sendo chamado. */}
        {state === "SEARCHING" ? (
          <div className="mt-5 rounded-2xl bg-primary/10 p-4 text-center text-lg font-semibold" role="status">
            🔎 {S.searching}
          </div>
        ) : null}

        {/* Chamada em curso (lado de quem pediu) — só depois da eleição. */}
        {(state === "DESTINATION_FOUND" || state === "RINGING" || state === "ACKNOWLEDGED") && conv.isCaller ? (
          <div className="mt-5 grid gap-3">
            <p className="rounded-2xl bg-primary/10 p-4 text-center text-lg font-semibold">
              {state === "DESTINATION_FOUND" ? `✅ ${S.destinationFound}` : `📞 ${S.calling}`}
            </p>
            {state === "ACKNOWLEDGED" ? (
              <p className="text-center text-sm text-muted-foreground">
                ✅ {S.callDelivered} · {S.waitingAccept(peerName)}
              </p>
            ) : null}
            {conv.callNotDelivered ? (
              <p className="text-center text-sm font-semibold text-warning" role="alert">
                ⚠️ {S.callNotDelivered}
              </p>
            ) : null}
            <button type="button" onClick={() => void conv.cancel()} className="btn-base btn-danger w-full">
              ✕ {S.cancelCall}
            </button>
          </div>
        ) : null}

        {/* Chamada recebida: só o destinatário eleito pelo servidor vê isto. */}
        {(state === "RINGING" || state === "ACKNOWLEDGED") && conv.isCallee ? (
          <div className="mt-5 grid gap-3 rounded-2xl border border-primary bg-primary/10 p-5" role="alertdialog" aria-label={S.incomingCall(peerName)}>
            <p className="text-center text-2xl font-black">📞 {S.incomingCall(peerName)}</p>
            <p className="text-center text-sm text-muted-foreground">{S.callDelivered}</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void onAccept()}
                className="btn-base btn-primary w-full text-lg"
              >
                ✓ {S.accept}
              </button>
              <button type="button" onClick={() => void conv.reject()} className="btn-base btn-danger w-full text-lg">
                ✕ {S.decline}
              </button>
            </div>
          </div>
        ) : null}

        {/* Conversa ativa */}
        {state === "ACTIVE" || state === "ACCEPTED" ? (
          <div className="mt-5 grid gap-3">
            {/* Faixa de estado: sempre diz o que está acontecendo */}
            <div
              className={`rounded-2xl p-3 text-center text-base font-bold ${
                isMyTurn ? "bg-success/15 text-foreground" : "bg-secondary text-foreground"
              }`}
              role="status"
            >
              {state === "ACCEPTED"
                ? `⏳ ${S.conversationStarted(peerName)}`
                : isMyTurn
                  ? `🎤 ${S.yourTurn}`
                  : peerSpeaking
                    ? `👂 ${S.waitPeer(peerName)}`
                    : peerPlaying
                      ? `🔊 ${S.playing}`
                      : listening
                        ? `🎙️ ${S.recording}`
                        : `⏳ ${S.waitPeer(peerName)}`}
            </div>

            {/* Um botão, uma ação por estado */}
            {!mediaReady ? (
              <button type="button" disabled className="btn-base btn-primary w-full text-lg opacity-70">
                ⏳ {isMyTurn ? S.enableMic : S.waitButton}
              </button>
            ) : listening ? (
              <button type="button" onClick={onSpeakStop} className="btn-base btn-danger w-full py-6 text-2xl">
                ⏹ {S.stopButton}
              </button>
            ) : isMyTurn ? (
              <button type="button" onClick={onSpeakStart} className="btn-base btn-primary w-full py-6 text-2xl">
                🎤 {S.speakButton}
              </button>
            ) : (
              <button type="button" disabled className="btn-base w-full py-6 text-2xl bg-secondary text-muted-foreground">
                {peerSpeaking ? `⏳ ${S.translatingButton}` : peerPlaying ? `🔊 ${S.playingButton}` : `⏳ ${S.waitButton}`}
              </button>
            )}
            <p className="text-center text-sm text-muted-foreground">
              {listening ? S.tapToStop : isMyTurn ? S.tapToSpeak : S.waitPeer(peerName)}
            </p>

            {partial ? <p className="italic text-muted-foreground">{partial}…</p> : null}

            {/* Som bloqueado pelo navegador: um toque resolve e a conversa
                segue normalmente enquanto isso. */}
            {soundBlocked ? (
              <button
                type="button"
                onClick={() => void interpreterRef.current?.unlockAudio()}
                className="btn-base btn-primary w-full"
              >
                🔈 {S.enableSound}
              </button>
            ) : null}

            {/* Aviso de inatividade com ação clara */}
            {conv.inactivityWarningSeconds !== null ? (
              <div className="rounded-2xl border border-warning bg-warning/10 p-4" role="alert">
                <p className="font-semibold">⏰ {S.inactivityWarning(conv.inactivityWarningSeconds)}</p>
                <button
                  type="button"
                  onClick={() => conv.notifyActivity()}
                  className="btn-base btn-primary mt-2 w-full"
                >
                  👆 {S.continueConversation}
                </button>
              </div>
            ) : null}

            <button type="button" onClick={() => void onEnd()} className="btn-base btn-danger w-full text-lg">
              ■ {S.endConversation}
            </button>
          </div>
        ) : null}

        {/* Estados de microfone, sempre com o próximo passo */}
        {micText[mic] ? (
          <div className="mt-4 rounded-2xl border border-warning bg-warning/10 p-4" role="alert">
            <p className="font-semibold">🎙️ {micText[mic]}</p>
            {mic === "DENIED" || mic === "IN_USE" || mic === "UNAVAILABLE" ? (
              <button type="button" onClick={() => void startMedia()} className="btn-base btn-primary mt-3 w-full">
                {S.enableMic}
              </button>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-2xl bg-destructive/10 p-4 text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        {/* Encerramento nunca ambíguo */}
        {terminal ? (
          <div className="mt-5 grid gap-3">
            <p className="rounded-2xl bg-secondary p-4 text-center text-lg font-semibold" role="status">
              {state === "REJECTED" ? "🚫" : state === "TIMEOUT" ? "⏰" : "👋"} {endedText()}
            </p>
            {finalSeconds !== null ? (
              <p className="text-center text-muted-foreground">
                {fmt(finalSeconds)}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => {
                onEnded?.();
              }}
              className="btn-base btn-primary w-full text-lg"
            >
              {S.backToStart}
            </button>
          </div>
        ) : null}

        <p className="mt-4 text-sm text-muted-foreground">
          Cada pessoa usa o próprio aparelho. Para melhor qualidade, use fone de ouvido: dois
          aparelhos próximos em alto-falante podem causar realimentação acústica.
        </p>
      </div>

      {/* Histórico visual da conversa */}
      {lines.length ? (
        <div className="card-soft p-5">
          <h2 className="mb-3 text-base font-semibold text-muted-foreground">Conversa</h2>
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
                    {l.mine ? S.you : peerName}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {getLanguage(l.fromLanguage).flag} {l.original}
                  </p>
                  <p className="text-lg font-semibold">
                    {getLanguage(l.toLanguage).flag} {l.translated}
                  </p>
                  {l.mine && l.status ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {l.status === "sending" ? `⏳ ${S.sending}` : `✓ ${S.sent}`}
                    </p>
                  ) : null}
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
