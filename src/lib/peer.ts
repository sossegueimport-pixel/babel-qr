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
