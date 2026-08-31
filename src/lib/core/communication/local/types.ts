/**
 * CORE / Communication / Local — contrato de transporte local.
 * A aplicação NUNCA fala com Bluetooth ou Wi-Fi Direct diretamente; ela fala
 * com o LocalCommunicationService, que escolhe o transporte disponível.
 */
import type { TransportId } from "../../connectivity";

/** Onde a capacidade pode existir de fato. */
export type Runtime = "browser" | "pwa" | "native";

export interface TransportAvailability {
  available: boolean;
  /** Motivo legível para diagnóstico interno (não é mensagem de usuário). */
  reason?:
    | "supported"
    | "requires_native_app"
    | "requires_user_gesture"
    | "unsupported_platform"
    | "permission_denied";
  /** Runtimes onde este transporte pode funcionar. */
  runtimes: Runtime[];
}

export interface LocalMessage {
  type: "line" | "ready" | "end";
  original?: string;
  translated?: string;
  fromLanguage?: string;
  toLanguage?: string;
}

export interface LocalConnection {
  transport: TransportId;
  send: (msg: LocalMessage) => void;
  close: () => Promise<void>;
}

export interface LocalTransport {
  readonly id: TransportId;
  /** Descobre se este aparelho/runtime consegue usar o transporte. */
  probe(): Promise<TransportAvailability>;
  /** Conecta à sessão local identificada por uma chave não sensível. */
  connect(
    roomKey: string,
    handlers: { onMessage: (msg: LocalMessage) => void; onPeerPresence?: (p: boolean) => void },
  ): Promise<LocalConnection>;
}
