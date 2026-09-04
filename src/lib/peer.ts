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
  | {
      type: "line";
      original: string;
      translated: string;
      fromLanguage: string;
      toLanguage: string;
      eventId?: string;
    }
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

/**
 * Remove canais antigos do mesmo tópico (remontagem/StrictMode) antes de
 * assinar. `removeChannel` só tira o canal da lista quando o unsubscribe
 * retorna "ok"; se o socket estiver reconectando o canal ficaria preso e o
 * próximo `supabase.channel(topic)` o reutilizaria já inscrito, o que quebra
 * o registro de callbacks de presença. Por isso forçamos teardown + _remove.
 */
async function removeStaleChannels(topic: string) {
  const rt = supabase.realtime as unknown as {
    getChannels: () => Array<{ topic: string; unsubscribe: () => Promise<unknown>; teardown: () => void }>;
    _remove: (channel: unknown) => void;
  };
  const stale = rt.getChannels().filter((c) => c.topic === `realtime:${topic}`);
  await Promise.all(
    stale.map(async (c) => {
      try {
        await Promise.race([
          c.unsubscribe(),
          new Promise((resolve) => setTimeout(resolve, 2000)),
        ]);
      } catch {
        /* ignora */
      }
      try {
        c.teardown();
      } catch {
        /* ignora */
      }
      rt._remove(c);
    }),
  );
}

export async function connectPeer(
  roomKey: string,
  role: PeerRole,
  handlers: PeerHandlers,
): Promise<PeerChannel> {
  const topic = `talk:${roomKey}`;
  await removeStaleChannels(topic);
  const channel = supabase.channel(topic, {
    config: { broadcast: { self: false }, presence: { key: role } },
  });

  channel.on("broadcast", { event: "msg" }, (payload) => {
    const msg = payload["payload"] as PeerMessage | undefined;
    if (msg && typeof msg.type === "string") handlers.onMessage(msg);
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
    handlers.onStatus?.(status);
    if (status === "SUBSCRIBED") void channel.track({ role, at: Date.now() });
  });

  return {
    send: (msg) => {
      void channel.send({ type: "broadcast", event: "msg", payload: msg });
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
export async function connectLobby(
  roomKey: string,
  role: PeerRole,
  onPeerCalling: (calling: boolean) => void,
): Promise<LobbyChannel> {
  const topic = `lobby:${roomKey}`;
  await removeStaleChannels(topic);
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
