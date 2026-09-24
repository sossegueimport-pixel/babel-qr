/**
 * useConversation — único hook que une:
 * máquina de estados (pura) + canal de sinais (peer.ts) + fonte autoritativa
 * (conversation.functions → conversation_rooms).
 *
 * Regras:
 * - Toda ação crítica vai ao servidor; o broadcast espelha o resultado com
 *   sequence para dedupe e convergência imediata.
 * - Mensagens com sequence <= aplicada são descartadas.
 * - Ao (re)assinar o canal, o estado é ressincronizado do servidor.
 * - Timers de ring/ack/inatividade derivam dos timestamps do servidor.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { contiguousWatermark, type ServerUtteranceStatus } from "./utterance-machine";
import { connectPeer, type PeerChannel, type PeerMessage, type PeerRole } from "@/lib/peer";
import {
  signalConversation,
  getConversationState,
  sendUtterance as sendUtteranceFn,
  completeUtteranceTranslation as completeUtteranceFn,
  pullUtterances,
  type PointStatus,
} from "@/lib/conversation.functions";
import {
  isCallPhase,
  TERMINAL_STATES,
  type ConversationAction,
  type ConversationState,
  type EndReason,
  type TurnPhase,
} from "./machine";

const EMPTY_POINT: PointStatus = {
  counterpartPresent: false,
  counterpartAvailable: false,
  canStartCall: false,
  waiting: "no_counterpart",
  participants: [],
};

export type ConnectionStatus = "online" | "reconnecting" | "offline";

export interface ConversationTimeouts {
  inactivityTimeoutSeconds: number;
  warningBeforeTimeoutSeconds: number;
  ringTimeoutSeconds: number;
  ackTimeoutSeconds: number;
}

export interface TurnInfo {
  holderRole: PeerRole;
  phase: TurnPhase;
}

export interface UseConversationOptions {
  /** Chave do canal realtime: demoCode (demo) ou sessionId (sessão). */
  roomKey: string | null;
  role: PeerRole;
  sessionId: string | null;
  demoCode?: string | null;
  demoToken?: string | null;
  /**
   * Fala confirmada pelo servidor. Chamado uma única vez por fala, na ordem
   * do servidor, venha ela pelo realtime ou pela recuperação.
   */
  onUtterance?: (u: ConfirmedUtterance) => void;
}

export interface ConfirmedUtterance {
  utteranceId: string;
  seq: number;
  /** true = eu falei; false = falou a outra pessoa. */
  mine: boolean;
  fromLanguage: string;
  toLanguage: string;
  original: string;
  translated: string;
  /** Estado autoritativo do servidor. Só chegam falas resolvidas. */
  status: ServerUtteranceStatus;
  audioMs: number;
}

export interface ConversationApi {
  state: ConversationState;
  sequence: number;
  endReason: EndReason | null;
  isCaller: boolean;
  isCallee: boolean;
  youAre: "tourist" | "merchant";
  merchantName: string | null;
  attendantName: string | null;
  peerPresent: boolean;
  /** Leitura autoritativa do ponto: quem está lá e quem pode receber. */
  point: PointStatus;
  /** Por que não é possível chamar agora (vem do servidor, nunca inferido). */
  notice: "no_counterpart" | "no_availability" | null;
  connection: ConnectionStatus;
  turn: TurnInfo;
  timeouts: ConversationTimeouts;
  callNotDelivered: boolean;
  inactivityWarningSeconds: number | null;
  /** Ações da máquina (persistem no servidor e espelham no peer). */
  call: () => Promise<void>;
  accept: () => Promise<void>;
  reject: () => Promise<void>;
  cancel: () => Promise<void>;
  activate: () => Promise<void>;
  end: () => Promise<void>;
  /** Atividade humana real: reseta o timer de inatividade (throttled). */
  notifyActivity: () => void;
  /** Fase transitória do turno — broadcast puro, sem persistência. */
  sendTurn: (phase: TurnPhase, holderRole: PeerRole) => void;
  /**
   * Registra a fala no servidor e avisa a outra ponta. Resolve somente após a
   * confirmação: nada é apresentado como enviado antes disso.
   */
  sendUtterance: (msg: {
    utteranceId: string;
    audioMs: number;
    fromLanguage: string;
    toLanguage: string;
  }) => Promise<{ utteranceId: string; seq: number; status: ServerUtteranceStatus }>;
  /** Conclui a tradução de uma fala já confirmada (único ponto de consumo). */
  completeUtterance: (
    msg: { utteranceId: string } & ({ ok: true; original: string; translated: string } | { ok: false }),
  ) => Promise<{ utteranceId: string; seq: number; status: ServerUtteranceStatus }>;
  /** Informa que a reprodução de uma fala recebida começou neste aparelho. */
  markPlaybackStarted: (utteranceId: string) => void;
  /** Informa que a reprodução terminou de fato neste aparelho. */
  markPlaybackCompleted: (utteranceId: string) => void;
  resync: () => Promise<void>;
}

const DEFAULT_TIMEOUTS: ConversationTimeouts = {
  inactivityTimeoutSeconds: 180,
  warningBeforeTimeoutSeconds: 30,
  ringTimeoutSeconds: 45,
  ackTimeoutSeconds: 8,
};

function maskDiagnosticId(value: string | null | undefined) {
  if (!value) return "none";
  if (value.length <= 8) return `${value.slice(0, 3)}…`;
  return `${value.slice(0, 6)}…${value.slice(-3)}`;
}

export function useConversation(opts: UseConversationOptions): ConversationApi {
  const [state, setState] = useState<ConversationState>("IDLE");
  const [sequence, setSequence] = useState(0);
  const [endReason, setEndReason] = useState<EndReason | null>(null);
  const [isCaller, setIsCaller] = useState(false);
  const [youAre, setYouAre] = useState<"tourist" | "merchant">("guest" === opts.role ? "tourist" : "merchant");
  const [merchantName, setMerchantName] = useState<string | null>(null);
  const [attendantName, setAttendantName] = useState<string | null>(null);
  const [peerPresent, setPeerPresent] = useState(false);
  const [connection, setConnection] = useState<ConnectionStatus>("reconnecting");
  const [turn, setTurn] = useState<TurnInfo>({ holderRole: opts.role, phase: "NONE" });
  const [timeouts, setTimeouts] = useState<ConversationTimeouts>(DEFAULT_TIMEOUTS);
  const [callNotDelivered, setCallNotDelivered] = useState(false);
  const [inactivityWarningSeconds, setInactivityWarningSeconds] = useState<number | null>(null);
  const [isCallee, setIsCallee] = useState(false);
  const [point, setPoint] = useState<PointStatus>(EMPTY_POINT);
  const [notice, setNotice] = useState<"no_counterpart" | "no_availability" | null>(null);

  const channelRef = useRef<PeerChannel | null>(null);
  const seqRef = useRef(0);
  const stateRef = useRef<ConversationState>("IDLE");
  const isCallerRef = useRef(false);
  const stateUpdatedAtRef = useRef<number>(Date.now());
  const lastActivityAtRef = useRef<number>(Date.now());
  const ackedRef = useRef(false);
  const lastActivitySentRef = useRef(0);
  const seenEventsRef = useRef<Set<string>>(new Set());
  // Falas: ordem e dedupe são do servidor; aqui só evitamos exibir duas vezes.
  const lastSeqRef = useRef(0);
  const seenUtterancesRef = useRef<Set<string>>(new Set());
  const playbackQueueRef = useRef<string[]>([]);
  const playbackDoneRef = useRef<string[]>([]);
  const pullingRef = useRef(false);
  const pullRef = useRef<() => Promise<void>>(async () => undefined);
  const onUtteranceRef = useRef(opts.onUtterance);
  onUtteranceRef.current = opts.onUtterance;

  const trace = useCallback(
    (step: string, details: Record<string, unknown> = {}) => {
      console.info("[conversation-diag]", {
        step,
        room: maskDiagnosticId(opts.roomKey),
        session: maskDiagnosticId(opts.sessionId),
        role: opts.role,
        ...details,
      });
    },
    [opts.roomKey, opts.sessionId, opts.role],
  );

  const signalPayload = useCallback(
    () => ({
      sessionId: opts.sessionId,
      demoCode: opts.demoCode ?? null,
      demoToken: opts.demoToken ?? null,
    }),
    [opts.sessionId, opts.demoCode, opts.demoToken],
  );

  const applyAuthoritative = useCallback(
    (r: {
      state: ConversationState;
      sequence: number;
      endReason: EndReason | null;
      isCaller: boolean;
      isCallee?: boolean;
      notice?: "no_counterpart" | "no_availability" | null;
      point?: PointStatus;
      stateUpdatedAt?: string;
      lastActivityAt?: string;
      youAre?: "tourist" | "merchant";
      merchantName?: string | null;
      attendantName?: string | null;
      timeouts?: ConversationTimeouts;
    }) => {
      // A leitura do ponto é sempre a mais recente, mesmo quando o estado da
      // conversa não avançou: presença muda sem mudar a conversa.
      if (r.point) setPoint(r.point);
      if (r.notice !== undefined) setNotice(r.notice);
      if (r.sequence < seqRef.current) return; // dedupe/convergência
      seqRef.current = r.sequence;
      stateRef.current = r.state;
      setSequence(r.sequence);
      setState(r.state);
      setEndReason(r.endReason);
      setIsCaller(r.isCaller);
      if (r.isCallee !== undefined) setIsCallee(r.isCallee);
      isCallerRef.current = r.isCaller;
      if (r.stateUpdatedAt) stateUpdatedAtRef.current = new Date(r.stateUpdatedAt).getTime();
      if (r.lastActivityAt) lastActivityAtRef.current = new Date(r.lastActivityAt).getTime();
      if (r.youAre) setYouAre(r.youAre);
      if (r.merchantName !== undefined) setMerchantName(r.merchantName);
      if (r.attendantName !== undefined) setAttendantName(r.attendantName);
      if (r.timeouts) setTimeouts(r.timeouts);
      trace("client_applied", {
        sequence: r.sequence,
        status: r.state,
        caller: r.isCaller,
        source: "authoritative",
      });
    },
    [trace],
  );

  const resync = useCallback(async () => {
    try {
      const r = await getConversationState({ data: signalPayload() });
      applyAuthoritative(r);
    } catch (error) {
      trace("authoritative_resync_failed", {
        error: error instanceof Error ? error.name : "unknown",
      });
      /* sala ainda não autorizada ou indisponível; mantém estado local */
    }
  }, [applyAuthoritative, signalPayload, trace]);

  const signal = useCallback(
    async (action: ConversationAction) => {
      const eventId = crypto.randomUUID();
      trace("signal_requested", { action, event: maskDiagnosticId(eventId), sequence: seqRef.current });
      const r = await signalConversation({ data: { ...signalPayload(), action, eventId } });
      trace("server_confirmed", {
        action,
        event: maskDiagnosticId(eventId),
        sequence: r.sequence,
        status: r.state,
      });
      applyAuthoritative(r);
      channelRef.current?.send({
        type: "signal",
        action,
        state: r.state,
        sequence: r.sequence,
        eventId,
        endReason: r.endReason,
        at: Date.now(),
      });
    },
    [applyAuthoritative, signalPayload, trace],
  );

  // Canal realtime: espelho + presença. Ao (re)assinar, ressincroniza.
  useEffect(() => {
    if (!opts.roomKey) return;
    const channel = connectPeer(opts.roomKey, opts.role, {
      onMessage: (msg) => {
        if (msg.type === "signal") {
          trace("signal_received", {
            action: msg.action,
            event: maskDiagnosticId(msg.eventId),
            sequence: msg.sequence,
            status: msg.state,
          });
          if (seenEventsRef.current.has(msg.eventId)) return;
          seenEventsRef.current.add(msg.eventId);
          if (msg.sequence > seqRef.current) {
            seqRef.current = msg.sequence;
            stateRef.current = msg.state;
            setSequence(msg.sequence);
            setState(msg.state);
            setEndReason(msg.endReason ?? null);
            stateUpdatedAtRef.current = msg.at;
            lastActivityAtRef.current = msg.at;
            trace("client_applied", {
              action: msg.action,
              event: maskDiagnosticId(msg.eventId),
              sequence: msg.sequence,
              status: msg.state,
              source: "realtime",
            });
          }
          // Broadcast acelera a atualização, mas não carrega todos os campos
          // autoritativos (como isCaller). Releia a sala para convergir.
          void resync();
          return;
        }
        if (msg.type === "turn") {
          setTurn({ holderRole: msg.holderRole, phase: msg.phase });
          return;
        }
        if (msg.type === "utterance") {
          // Realtime é acelerador: só antecipa a leitura autoritativa.
          void pullRef.current();
          return;
        }
        if (msg.type === "ready") {
          setPeerPresent(true);
          return;
        }
      },
      onPeerPresence: setPeerPresent,
      onStatus: (status) => {
        if (status === "SUBSCRIBED") {
          setConnection("online");
          void resync();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnection("reconnecting");
        } else if (status === "CLOSED") {
          setConnection("offline");
        }
      },
    });
    channelRef.current = channel;
    void resync();
    return () => {
      channelRef.current = null;
      void channel.leave();
    };
  }, [opts.roomKey, opts.role, resync, trace]);

  // O broadcast acelera a interface, mas não garante entrega. Enquanto a sala
  // existir, ambos os clientes convergem periodicamente pela fonte autoritativa.
  useEffect(() => {
    if (!opts.roomKey) return;
    const id = setInterval(() => void resync(), isCallPhase(stateRef.current) ? 1000 : 3000);
    return () => clearInterval(id);
  }, [opts.roomKey, resync]);

  // Só o destinatário ELEITO pelo servidor confirma entrega (ack). O ring já
  // veio do servidor: o cliente nunca decide que está tocando em alguém.
  useEffect(() => {
    if (state !== "RINGING" || !isCallee || isCaller || ackedRef.current) return;
    ackedRef.current = true;
    trace("ack_generated", { sequence });
    void (async () => {
      try {
        await signal("ack");
      } catch {
        ackedRef.current = false;
      }
    })();
  }, [state, isCallee, isCaller, signal, sequence, trace]);

  useEffect(() => {
    if (!isCaller || (state !== "ACKNOWLEDGED" && state !== "RINGING")) return;
    trace("ack_received", { sequence, status: state });
  }, [isCaller, sequence, state, trace]);

  // Novo ciclo de chamada: reabilita o ack local.
  useEffect(() => {
    if (state === "IDLE") ackedRef.current = false;
  }, [state]);

  // Timers derivados dos timestamps do servidor (1s).
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const s = stateRef.current;
      const sinceState = (now - stateUpdatedAtRef.current) / 1000;
      const sinceActivity = (now - lastActivityAtRef.current) / 1000;

      setCallNotDelivered(
        isCallerRef.current && s === "RINGING" && sinceState >= timeouts.ackTimeoutSeconds,
      );

      if (isCallPhase(s) && sinceState >= timeouts.ringTimeoutSeconds) {
        void signal("timeout").catch(() => undefined);
        return;
      }
      if (s === "ACTIVE" || s === "ACCEPTED") {
        const remaining = timeouts.inactivityTimeoutSeconds - sinceActivity;
        if (remaining <= 0) {
          void signal("timeout").catch(() => undefined);
          return;
        }
        setInactivityWarningSeconds(
          remaining <= timeouts.warningBeforeTimeoutSeconds ? Math.ceil(remaining) : null,
        );
      } else {
        setInactivityWarningSeconds(null);
      }
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timeouts, signal]);

  const call = useCallback(async () => {
    setTurn({ holderRole: opts.role, phase: "NONE" });
    setNotice(null);
    // O servidor decide se existe destinatário. Se não existir, ele devolve
    // IDLE + notice e a tela continua apenas aguardando — nunca "chamando".
    await signal("call");
  }, [signal, opts.role]);

  const accept = useCallback(async () => {
    await signal("accept");
  }, [signal]);

  const reject = useCallback(async () => {
    await signal("reject");
  }, [signal]);

  const cancel = useCallback(async () => {
    await signal("cancel");
  }, [signal]);

  const activate = useCallback(async () => {
    if (stateRef.current === "ACTIVE") return;
    await signal("activate");
  }, [signal]);

  const end = useCallback(async () => {
    await signal("end");
  }, [signal]);

  const notifyActivity = useCallback(() => {
    const now = Date.now();
    lastActivityAtRef.current = now;
    if (now - lastActivitySentRef.current < 15000) return;
    lastActivitySentRef.current = now;
    void signal("activity").catch(() => undefined);
  }, [signal]);

  const sendTurn = useCallback(
    (phase: TurnPhase, holderRole: PeerRole) => {
      setTurn({ holderRole, phase });
      channelRef.current?.send({ type: "turn", phase, holderRole, at: Date.now() });
      notifyActivity();
    },
    [notifyActivity],
  );

  /**
   * Leitura autoritativa das falas novas — mesmo caminho para realtime e para
   * recuperação, então uma fala recebida duas vezes aparece uma vez só.
   */
  const pull = useCallback(async () => {
    if (pullingRef.current) return;
    pullingRef.current = true;
    try {
      const playbackStarted = playbackQueueRef.current.splice(0, 20);
      const playbackCompleted = playbackDoneRef.current.splice(0, 20);
      const r = await pullUtterances({
        data: { ...signalPayload(), afterSeq: lastSeqRef.current, playbackStarted, playbackCompleted },
      });
      // Ordem de envio = ordem de entrega: a marca só avança por falas
      // resolvidas; uma fala ainda traduzindo segura as seguintes.
      const mark = contiguousWatermark(lastSeqRef.current, r.utterances);
      for (const u of r.utterances) {
        if (u.seq > mark) break;
        if (u.status === "SENT") continue;
        if (seenUtterancesRef.current.has(u.utteranceId)) continue;
        seenUtterancesRef.current.add(u.utteranceId);
        onUtteranceRef.current?.(u);
      }
      lastSeqRef.current = mark;
    } catch {
      /* sem autorização/sala ainda: a próxima tentativa recupera */
    } finally {
      pullingRef.current = false;
    }
  }, [signalPayload]);
  pullRef.current = pull;

  // Recuperação contínua: se o realtime falhar, a conversa se refaz sozinha.
  useEffect(() => {
    if (!opts.roomKey) return;
    if (state !== "ACTIVE" && state !== "ACCEPTED") return;
    void pull();
    const id = setInterval(() => void pull(), 2000);
    return () => clearInterval(id);
  }, [opts.roomKey, state, pull]);

  /**
   * Envia uma fala. Ela só existe para a outra ponta depois que o servidor
   * confirma; o broadcast apenas avisa que há novidade.
   */
  const sendUtterance = useCallback(
    async (msg: { utteranceId: string; audioMs: number; fromLanguage: string; toLanguage: string }) => {
      const r = await sendUtteranceFn({ data: { ...signalPayload(), ...msg } });
      // A minha própria fala é acompanhada localmente: não a reapresento.
      seenUtterancesRef.current.add(r.utteranceId);
      notifyActivity();
      return r;
    },
    [notifyActivity, signalPayload],
  );

  const completeUtterance = useCallback(
    async (
      msg: { utteranceId: string } & ({ ok: true; original: string; translated: string } | { ok: false }),
    ) => {
      const r = await completeUtteranceFn({ data: { ...signalPayload(), ...msg } });
      channelRef.current?.send({ type: "utterance", utteranceId: r.utteranceId, seq: r.seq });
      return r;
    },
    [signalPayload],
  );

  const markPlaybackCompleted = useCallback((utteranceId: string) => {
    playbackDoneRef.current.push(utteranceId);
  }, []);

  /** Marca (na próxima leitura) que a reprodução começou neste aparelho. */
  const markPlaybackStarted = useCallback((utteranceId: string) => {
    playbackQueueRef.current.push(utteranceId);
  }, []);

  return {
    state,
    sequence,
    endReason,
    isCaller,
    isCallee,
    point,
    notice,
    youAre,
    merchantName,
    attendantName,
    peerPresent,
    connection,
    turn,
    timeouts,
    callNotDelivered,
    inactivityWarningSeconds,
    call,
    accept,
    reject,
    cancel,
    activate,
    end,
    notifyActivity,
    sendTurn,
    sendUtterance,
    completeUtterance,
    markPlaybackStarted,
    markPlaybackCompleted,
    resync,
  };
}

export { TERMINAL_STATES, isCallPhase };
export type { ConversationState, EndReason, TurnPhase };
