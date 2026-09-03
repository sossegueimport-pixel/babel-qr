// Canal de conversa entre os dois dispositivos da mesma sessão.
// Só trafega texto já traduzido — nenhum áudio e nada é armazenado.
import { supabase } from "@/integrations/supabase/client";

export type PeerRole = "host" | "guest";

export type PeerMessage =
  | {
      type: "line";
      original: string;
      translated: string;
      fromLanguage: string;
      toLanguage: string;
    }
  | { type: "ready" }
  | { type: "end" };

export interface PeerHandlers {
  onMessage: (msg: PeerMessage) => void;
  onPeerPresence?: (present: boolean) => void;
}

export interface PeerChannel {
  send: (msg: PeerMessage) => void;
  leave: () => Promise<void>;
}

export function connectPeer(roomKey: string, role: PeerRole, handlers: PeerHandlers): PeerChannel {
  const channel = supabase.channel(`talk:${roomKey}`, {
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
export function connectLobby(
  roomKey: string,
  role: PeerRole,
  onPeerCalling: (calling: boolean) => void,
): LobbyChannel {
  const channel = supabase.channel(`lobby:${roomKey}`, {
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
