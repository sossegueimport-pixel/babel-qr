// Canal de conversa entre os dois dispositivos da mesma sessão.
// Só trafega texto já traduzido e sinais de controle — nenhum áudio e nada
// é armazenado. O estado compartilhado da conversa também é espelhado aqui
// (com sequence para dedupe/convergência), mas a fonte autoritativa é o
// servidor (conversation_rooms via conversation.functions).
import { supabase } from "@/integrations/supabase/client";
import type {
  ConversationAction,
  ConversationState,
  EndReason,
  TurnPhase,
} from "@/lib/core/conversation/machine";

export type PeerRole = "host" | "guest";

export type PeerMessage =
  /**
   * Aviso de que existe fala nova JÁ confirmada pelo servidor. Só carrega o
   * identificador: o conteúdo e a ordem vêm sempre do servidor, para que
   * realtime e recuperação sigam exatamente o mesmo caminho.
   */
  | { type: "utterance"; utteranceId: string; seq: number }
  | { type: "ready" }
  /** Espelho do estado autoritativo: aplicar somente se sequence > local. */
  | {
      type: "signal";
      action: ConversationAction;
      state: ConversationState;
      sequence: number;
      eventId: string;
      endReason?: EndReason | null;
      at: number;
    }
  /** Fase transitória do turno (falando/traduzindo/reproduzindo). */
  | { type: "turn"; phase: TurnPhase; holderRole: PeerRole; at: number }
  | { type: "end" };

export interface PeerHandlers {
  onMessage: (msg: PeerMessage) => void;
  onPeerPresence?: (present: boolean) => void;
  /** Mudança de saúde do canal: SUBSCRIBED, CHANNEL_ERROR, TIMED_OUT, CLOSED. */
  onStatus?: (status: string) => void;
}

export interface PeerChannel {
  send: (msg: PeerMessage) => void;
  leave: () => Promise<void>;
}

function maskDiagnosticId(value: string) {
  if (value.length <= 8) return `${value.slice(0, 3)}…`;
  return `${value.slice(0, 6)}…${value.slice(-3)}`;
}

function traceRealtime(
  step: string,
  details: { roomKey: string; role: PeerRole; status?: string; msg?: PeerMessage },
) {
  const msg = details.msg;
  console.info("[conversation-diag]", {
    step,
    room: maskDiagnosticId(details.roomKey),
    sender: details.role,
    recipient: details.role === "host" ? "guest" : "host",
    status: details.status,
    event: msg && "eventId" in msg && msg.eventId ? maskDiagnosticId(msg.eventId) : undefined,
    action: msg?.type === "signal" ? msg.action : msg?.type,
    sequence: msg?.type === "signal" ? msg.sequence : undefined,
  });
}

/**
 * Remove canais antigos do mesmo tópico (remontagem/StrictMode) antes de
 * assinar. `removeChannel` só tira o canal da lista quando o unsubscribe
 * retorna "ok"; se o socket estiver reconectando o canal ficaria preso e o
 * próximo `supabase.channel(topic)` o reutilizaria já inscrito, o que quebra
 * o registro de callbacks de presença. Por isso forçamos teardown + _remove.
 */
function removeStaleChannels(topic: string) {
  const rt = supabase.realtime as unknown as {
    getChannels: () => Array<{ topic: string; unsubscribe: () => Promise<unknown>; teardown: () => void }>;
    _remove: (channel: unknown) => void;
  };
  const stale = rt.getChannels().filter((c) => c.topic === `realtime:${topic}`);
  for (const c of stale) {
    try {
      void c.unsubscribe();
    } catch {
      /* ignora */
    }
    try {
      c.teardown();
    } catch {
      /* ignora */
    }
    rt._remove(c);
  }
}

export function connectPeer(roomKey: string, role: PeerRole, handlers: PeerHandlers): PeerChannel {
  const topic = `talk:${roomKey}`;
  removeStaleChannels(topic);
  const channel = supabase.channel(topic, {
    config: { broadcast: { self: false }, presence: { key: role } },
  });

  channel.on("broadcast", { event: "msg" }, (payload) => {
    const msg = payload["payload"] as PeerMessage | undefined;
    if (msg && typeof msg.type === "string") {
      traceRealtime("realtime_received", { roomKey, role, msg });
      handlers.onMessage(msg);
    }
  });

  const syncPresence = () => {
    const state = channel.presenceState() as Record<string, unknown[]>;
    const others = Object.keys(state).filter((k) => k !== role);
    handlers.onPeerPresence?.(others.length > 0);
  };

  channel.on("presence", { event: "sync" }, syncPresence);
  channel.on("presence", { event: "join" }, syncPresence);
  channel.on("presence", { event: "leave" }, syncPresence);

  void channel.subscribe((status) => {
    traceRealtime("subscription_status", { roomKey, role, status });
    handlers.onStatus?.(status);
    if (status === "SUBSCRIBED") void channel.track({ role, at: Date.now() });
  });

  return {
    send: (msg) => {
      traceRealtime("realtime_publish_requested", { roomKey, role, msg });
      void channel.send({ type: "broadcast", event: "msg", payload: msg }).then((status) => {
        traceRealtime("realtime_published", { roomKey, role, msg, status });
      });
    },
    leave: async () => {
      try {
        await channel.untrack();
      } catch {
        /* ignora */
      }
      await supabase.removeChannel(channel);
    },
  };
}

export interface LobbyChannel {
  setCalling: (calling: boolean) => void;
  leave: () => Promise<void>;
}

/**
 * Canal de "sala de espera": fica ativo mesmo antes de a conversa começar,
 * para que cada aparelho saiba quando o outro iniciou uma chamada.
 */
export function connectLobby(
  roomKey: string,
  role: PeerRole,
  onPeerCalling: (calling: boolean) => void,
): LobbyChannel {
  const topic = `lobby:${roomKey}`;
  removeStaleChannels(topic);
  const channel = supabase.channel(topic, {
    config: { presence: { key: role } },
  });

  let calling = false;

  const sync = () => {
    const state = channel.presenceState() as Record<string, Array<Record<string, unknown>>>;
    const others = Object.entries(state).filter(([k]) => k !== role);
    onPeerCalling(others.some(([, entries]) => entries.some((e) => e["calling"] === true)));
  };

  channel.on("presence", { event: "sync" }, sync);
  channel.on("presence", { event: "join" }, sync);
  channel.on("presence", { event: "leave" }, sync);

  void channel.subscribe((status) => {
    if (status === "SUBSCRIBED") void channel.track({ role, calling, at: Date.now() });
  });

  return {
    setCalling: (next) => {
      calling = next;
      void channel.track({ role, calling: next, at: Date.now() });
    },
    leave: async () => {
      try {
        await channel.untrack();
      } catch {
        /* ignora */
      }
      await supabase.removeChannel(channel);
    },
  };
}
