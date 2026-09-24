/**
 * TranslationSession — única tela de conversa do produto (demo, turista QR,
 * atendente). Toda a coordenação de chamada/turno/estado vem de
 * useConversation (máquina pura + servidor autoritativo + espelho realtime).
 * Este componente só orquestra mídia (gravação local + motor de voz) e renderiza.
 *
 * O atendimento é uma conversa por MENSAGENS DE VOZ traduzidas, não uma
 * ligação contínua:
 *   Gravar → Parar → Ouvir/Apagar → ENVIAR → ACK do servidor → Traduzir →
 *   entrega → fila do receptor → reprodução de UM áudio por vez.
 * - vários áudios seguidos são permitidos (sem alternância rígida);
 * - gravação/revisão são locais: não chamam o Azure e não consomem minutos;
 * - a fila de reprodução é única por aparelho (PlaybackQueue) e serializada;
 * - encerramento nunca é ambíguo (quem encerrou é sempre nomeado);
 * - toda tela explica o próximo passo;
 * - reconnect recupera a conversa, não só a conexão.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getLanguage } from "@/lib/languages";
import { createSession, endSession, heartbeatSession } from "@/lib/sessions.functions";
import { getAzureToken, getDemoAzureToken } from "@/lib/azure.functions";
import { startRecording, type VoiceEngine, type Recorder, type RecordedClip, type Credential } from "@/lib/interpreter";
import { PlaybackQueue, type UtteranceState } from "@/lib/core/conversation/utterance-machine";
import type { PeerRole } from "@/lib/peer";
import { useConversation } from "@/lib/core/conversation/useConversation";
import { TERMINAL_STATES, type MicState } from "@/lib/core/conversation/machine";
import { getStrings, toInterfaceLanguage, type ConversationStrings } from "@/lib/core/conversation/strings";

function fmt(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Uma mensagem de voz na tela (estado por utteranceId, subordinado à conversa). */
type Msg = {
  id: string;
  n: number;
  mine: boolean;
  state: UtteranceState;
  fromLanguage: string;
  toLanguage: string;
  original: string;
  translated: string;
  durationMs: number;
  /** Só existe no remetente enquanto a mensagem ainda pode precisar de reenvio. */
  clip?: RecordedClip | undefined;
};

type Draft =
  | { state: "RECORDING"; startedAt: number }
  | { state: "RECORDED"; id: string; clip: RecordedClip };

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
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [recTick, setRecTick] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [mediaStarting, setMediaStarting] = useState(false);
  // Som bloqueado pelo navegador: é um aviso, nunca um estado da conversa.
  const [soundBlocked, setSoundBlocked] = useState(false);

  const engineRef = useRef<VoiceEngine | null>(null);
  const recorderRef = useRef<Recorder | null>(null);
  const reviewRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const holdRef = useRef({ recording: false, reviewing: false });

  const patch = useCallback((id: string, p: Partial<Msg>) => {
    setMsgs((prev) => prev.map((m) => (m.id === id ? { ...m, ...p } : m)));
  }, []);

  // Fila única de reprodução por aparelho: nunca dois áudios ao mesmo tempo.
  const queueRef = useRef<PlaybackQueue<Msg> | null>(null);
  if (!queueRef.current) {
    queueRef.current = new PlaybackQueue<Msg>((item) => void playItem(item));
    queueRef.current.hold(true); // até o motor de voz estar pronto
  }
  const refreshHold = () => {
    const h = holdRef.current;
    queueRef.current?.hold(!engineRef.current || h.recording || h.reviewing);
  };

  async function playItem(item: Msg) {
    const engine = engineRef.current;
    const queue = queueRef.current!;
    if (!engine) {
      queue.requeueFront(item.id);
      return;
    }
    setPlayingId(item.id);
    patch(item.id, { state: "PLAYING" });
    convRef.current?.sendTurn("PLAYING", role);
    convRef.current?.markPlaybackStarted(item.id);
    const r = await engine.play(item.toLanguage, item.translated);
    setPlayingId(null);
    convRef.current?.sendTurn("NONE", role);
    if (r === "played") {
      patch(item.id, { state: "PLAYED" });
      convRef.current?.markPlaybackCompleted(item.id);
      queue.finished(item.id);
    } else if (r === "blocked") {
      // Autoplay bloqueado: a fila fica intacta aguardando "Ativar som".
      patch(item.id, { state: "QUEUED" });
      setSoundBlocked(true);
      queue.requeueFront(item.id);
    } else {
      patch(item.id, { state: "PLAYBACK_FAILED" });
      queue.finished(item.id);
    }
  }

  const conv = useConversation({
    roomKey: roomKey ?? demoCode ?? sessionId,
    role,
    sessionId,
    demoCode,
    demoToken,
    // Só chega aqui o que o servidor já confirmou, na ordem dele e uma
    // única vez — venha pelo tempo real ou pela recuperação.
    onUtterance: (u) => {
      setMsgs((prev) => {
        if (prev.some((m) => m.id === u.utteranceId)) return prev;
        const n = prev.filter((m) => m.mine === u.mine).length + 1;
        const failed = u.status === "TRANSLATION_FAILED";
        const msg: Msg = {
          id: u.utteranceId,
          n,
          mine: u.mine,
          state: failed ? "TRANSLATION_FAILED" : u.mine ? "TRANSLATED" : "QUEUED",
          fromLanguage: u.fromLanguage,
          toLanguage: u.toLanguage,
          original: u.original,
          translated: u.translated,
          durationMs: u.audioMs,
        };
        if (!u.mine && !failed) queueMicrotask(() => queueRef.current?.enqueue(msg));
        return [...prev.slice(-40), msg];
      });
      convRef.current?.notifyActivity();
    },
  });
  const convRef = useRef<typeof conv | null>(null);
  convRef.current = conv;

  const peerName = peerNameOf(S, conv);
  const meLabel = conv.youAre === "tourist" ? S.tourist : S.merchant;

  // ---------- Mídia (mic + interpretador) ----------

  const stopMedia = useCallback(async () => {
    recorderRef.current?.cancel();
    recorderRef.current = null;
    setDraft(null);
    reviewRef.current?.pause();
    engineRef.current?.close();
    engineRef.current = null;
    refreshHold();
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
    if (engineRef.current || mediaStarting) return true;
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

      // Fora da gravação o microfone não captura nada (proteção contra eco).
      streamRef.current.getAudioTracks().forEach((t) => (t.enabled = false));

      // Demonstração pública não tem conta: token pelo caminho de demo,
      // que prova posse pelo par código+token da sala. O token só autoriza;
      // nenhuma chamada de tradução acontece aqui.
      const fetchCred = async (): Promise<Credential> =>
        demoCode && demoToken
          ? await demoTokenFn({ data: { sessionId: sid, demoCode, demoToken } })
          : await token({ data: { sessionId: sid } });
      let first: Credential | null = await fetchCred();
      const { createVoiceEngine } = await import("@/lib/interpreter");
      engineRef.current = await createVoiceEngine(async () => {
        if (first) {
          const c = first;
          first = null;
          return c;
        }
        return fetchCred();
      });
      refreshHold();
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
    setMsgs([]);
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

  useEffect(() => {
    if (draft?.state !== "RECORDING") return;
    const id = setInterval(() => setRecTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, [draft?.state]);

  // ---------- Mensagens de voz ----------

  function onRecord() {
    const stream = streamRef.current;
    if (!mediaReady || !stream || conv.state !== "ACTIVE") return;
    // Proteção contra eco: não gravar por cima de um áudio recebido tocando.
    if (queueRef.current?.current) return;
    setError(null);
    void engineRef.current?.unlockAudio();
    try {
      recorderRef.current = startRecording(stream);
    } catch {
      setError(S.micUnavailable);
      return;
    }
    holdRef.current.recording = true;
    refreshHold();
    setDraft({ state: "RECORDING", startedAt: Date.now() });
    conv.sendTurn("USER_SPEAKING", role);
  }

  function onStopRecording() {
    const rec = recorderRef.current;
    recorderRef.current = null;
    holdRef.current.recording = false;
    refreshHold();
    conv.sendTurn("NONE", role);
    if (!rec) return;
    const clip = rec.stop();
    if (clip.durationMs < 400) {
      setDraft(null);
      return;
    }
    setDraft({ state: "RECORDED", id: crypto.randomUUID(), clip });
  }

  function onListen() {
    if (draft?.state !== "RECORDED" || queueRef.current?.current) return;
    reviewRef.current?.pause();
    const url = URL.createObjectURL(draft.clip.wav);
    const el = new Audio(url);
    reviewRef.current = el;
    holdRef.current.reviewing = true;
    refreshHold();
    const done = () => {
      URL.revokeObjectURL(url);
      holdRef.current.reviewing = false;
      refreshHold();
    };
    el.onended = done;
    el.onerror = done;
    void el.play().catch(done);
  }

  function onDiscard() {
    reviewRef.current?.pause();
    holdRef.current.reviewing = false;
    refreshHold();
    setDraft(null);
  }

  /** ENVIAR: único gatilho que transforma a gravação em mensagem. */
  function onSend() {
    if (draft?.state !== "RECORDED") return;
    reviewRef.current?.pause();
    holdRef.current.reviewing = false;
    refreshHold();
    const { id, clip } = draft;
    setDraft(null); // já pode gravar o próximo — sem esperar resposta
    setMsgs((prev) => [
      ...prev.slice(-40),
      {
        id,
        n: prev.filter((m) => m.mine).length + 1,
        mine: true,
        state: "SENDING",
        fromLanguage: sourceLanguage,
        toLanguage: targetLanguage,
        original: "",
        translated: "",
        durationMs: clip.durationMs,
        clip,
      },
    ]);
    void deliver(id, clip);
  }

  async function deliver(id: string, clip: RecordedClip) {
    const c = convRef.current;
    if (!c) return;
    patch(id, { state: "SENDING" });
    try {
      // Idempotente: o mesmo id reenviado devolve a mesma mensagem.
      await c.sendUtterance({
        utteranceId: id,
        audioMs: clip.durationMs,
        fromLanguage: sourceLanguage,
        toLanguage: targetLanguage,
      });
    } catch {
      patch(id, { state: "SEND_FAILED" });
      return;
    }
    // Só depois do ACK do servidor o provedor de tradução é chamado.
    patch(id, { state: "PROCESSING" });
    let result: { original: string; translated: string } | null = null;
    try {
      result = await engineRef.current!.translateClip(clip.pcm, sourceLanguage, targetLanguage);
      if (!result.original || !result.translated) result = null;
    } catch {
      result = null;
    }
    try {
      const r = await c.completeUtterance(
        result ? { utteranceId: id, ok: true, ...result } : { utteranceId: id, ok: false },
      );
      patch(id, {
        state: r.status === "TRANSLATED" ? "TRANSLATED" : "TRANSLATION_FAILED",
        original: result?.original ?? "",
        translated: result?.translated ?? "",
        clip: undefined,
      });
    } catch {
      patch(id, { state: "TRANSLATION_FAILED", clip: undefined });
    }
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
  const peerRecording =
    state === "ACTIVE" && conv.turn.phase === "USER_SPEAKING" && conv.turn.holderRole !== role;
  const received = msgs.filter((m) => !m.mine);
  const mine = msgs.filter((m) => m.mine);
  const recSeconds = draft?.state === "RECORDING" ? Math.floor((Date.now() - draft.startedAt) / 1000) : 0;
  void recTick;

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
            {/* Faixa de estado: conversa por mensagens de voz, não ligação */}
            <div className="rounded-2xl bg-secondary p-3 text-center text-base font-bold" role="status">
              {state === "ACCEPTED"
                ? `⏳ ${S.conversationStarted(peerName)}`
                : draft?.state === "RECORDING"
                  ? `🔴 ${S.recording}`
                  : playingId
                    ? `🔊 ${S.voice.playingNow}`
                    : peerRecording
                      ? `🎙️ ${peerName}…`
                      : `🎤 ${S.yourTurn}`}
            </div>

            {!mediaReady ? (
              <button type="button" disabled className="btn-base btn-primary w-full text-lg opacity-70">
                ⏳ {S.enableMic}
              </button>
            ) : draft?.state === "RECORDING" ? (
              <div className="grid gap-3 rounded-2xl border border-destructive p-4 text-center">
                <p className="text-lg font-bold">🔴 {S.recording} · {fmt(recSeconds)}</p>
                <button type="button" onClick={onStopRecording} className="btn-base btn-danger w-full py-5 text-xl">
                  ⏹ {S.voice.stop}
                </button>
              </div>
            ) : draft?.state === "RECORDED" ? (
              <div className="grid gap-3 rounded-2xl border border-primary p-4">
                <p className="text-center font-semibold">
                  {S.voice.recorded} — {fmt(Math.round(draft.clip.durationMs / 1000))}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={onListen} disabled={Boolean(playingId)} className="btn-base btn-secondary">
                    ▶ {S.voice.listen}
                  </button>
                  <button type="button" onClick={onDiscard} className="btn-base btn-secondary">
                    🗑 {S.voice.discard}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onSend}
                  disabled={state !== "ACTIVE"}
                  className="btn-base btn-primary w-full py-5 text-xl"
                >
                  ➤ {S.voice.send}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onRecord}
                disabled={state !== "ACTIVE" || Boolean(playingId)}
                className="btn-base btn-primary w-full py-6 text-2xl disabled:opacity-60"
              >
                🎙 {S.voice.record}
              </button>
            )}
            <p className="text-center text-sm text-muted-foreground">
              {playingId && !draft ? S.voice.waitPlayback : S.voice.hint}
            </p>

            {/* Meus áudios enviados */}
            {mine.length ? (
              <ul className="grid gap-2">
                {mine.slice(-6).map((m) => (
                  <li key={m.id} className="rounded-2xl bg-secondary p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        🎙 {S.voice.audio(m.n)} · {fmt(Math.round(m.durationMs / 1000))}
                      </span>
                      <span className="text-muted-foreground">
                        {m.state === "SENDING"
                          ? S.sending
                          : m.state === "SENT"
                            ? `${S.sent} ✓`
                            : m.state === "PROCESSING"
                              ? `${S.sent} ✓ · ${S.translating}`
                              : m.state === "TRANSLATED"
                                ? S.voice.translatedOk
                                : m.state === "SEND_FAILED"
                                  ? S.voice.sendFailed
                                  : S.voice.translationFailed}
                      </span>
                    </div>
                    {m.translated ? <p className="mt-1 text-muted-foreground">{m.original} → {m.translated}</p> : null}
                    {m.state === "SEND_FAILED" && m.clip ? (
                      <button type="button" className="btn-base btn-secondary mt-2 w-full" onClick={() => void deliver(m.id, m.clip!)}>
                        {S.retry}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}

            {/* Fila do receptor: um áudio por vez */}
            {received.length ? (
              <div className="rounded-2xl bg-primary/10 p-3">
                <p className="mb-2 text-sm font-bold">{S.voice.received}</p>
                <ul className="grid gap-2">
                  {received.slice(-8).map((m) => (
                    <li key={m.id} className="text-sm">
                      <span className="font-semibold">
                        {m.state === "PLAYING" ? "▶" : m.state === "PLAYED" ? "✓" : m.state === "QUEUED" ? "○" : "⚠"}{" "}
                        {S.voice.audio(m.n)}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {m.state === "PLAYING"
                          ? S.voice.playingNow
                          : m.state === "PLAYED"
                            ? S.voice.played
                            : m.state === "QUEUED"
                              ? S.voice.queued
                              : S.voice.translationFailed}
                      </span>
                      {m.translated ? <p className="text-base font-semibold">{m.translated}</p> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Som bloqueado pelo navegador: um toque resolve e a conversa
                segue normalmente enquanto isso. */}
            {soundBlocked ? (
              <button
                type="button"
                onClick={() =>
                  void engineRef.current?.unlockAudio().then(() => {
                    setSoundBlocked(false);
                    queueRef.current?.resume();
                  })
                }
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

    </section>
  );
}
