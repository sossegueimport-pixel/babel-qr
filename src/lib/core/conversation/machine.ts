/**
 * Máquina de estados da conversa — módulo puro, sem React e sem rede.
 * A MESMA tabela de transições é usada pelo cliente (otimista) e pelo
 * servidor (autoritativo). O cliente envia AÇÕES, nunca estados.
 *
 * Dois planos deliberadamente separados:
 * - Estados PERSISTENTES da sessão (gravados no servidor).
 * - Estados TRANSITÓRIOS de mídia/turno (só realtime, nunca persistidos).
 */

export type ConversationState =
  | "IDLE"
  | "CALLING"
  | "ACKNOWLEDGED"
  | "RINGING"
  | "ACCEPTED"
  | "ACTIVE"
  | "REJECTED"
  | "CANCELED"
  | "ENDED"
  | "TIMEOUT"
  | "DISCONNECTED";

export type TurnPhase =
  | "NONE"
  | "USER_SPEAKING"
  | "PROCESSING"
  | "TRANSLATING"
  | "PLAYING"
  | "WAITING_OTHER";

export type MicState =
  | "UNKNOWN"
  | "PERMISSION_REQUIRED"
  | "GRANTED"
  | "DENIED"
  | "UNAVAILABLE"
  | "IN_USE";

export type ConversationAction =
  | "call"
  | "ack"
  | "ring"
  | "accept"
  | "reject"
  | "cancel"
  | "activate"
  | "end"
  | "timeout"
  | "disconnect"
  | "reconnect"
  /** Atividade humana: não transiciona, apenas reseta o timer de inatividade. */
  | "activity";

/** Papel do ator NA CHAMADA (não é o papel de conta). */
export type CallActor = "caller" | "callee" | "system";

/**
 * Motivo persistido na fonte autoritativa, sempre do ponto de vista da SALA.
 * A interface traduz para "você"/"a outra pessoa" conforme o papel local
 * (ended_by_caller + eu sou o caller ⇒ "Você encerrou").
 */
export type EndReason =
  | "ended_by_caller"
  | "ended_by_callee"
  | "rejected"
  | "canceled"
  | "timeout"
  | "disconnected";

export const TERMINAL_STATES: readonly ConversationState[] = [
  "REJECTED",
  "CANCELED",
  "ENDED",
  "TIMEOUT",
];

export interface Transition {
  next: ConversationState;
  endReason?: EndReason;
}

/**
 * Transição permitida? Retorna o destino ou null.
 * Regras de papel:
 * - só quem chamou pode `cancel`;
 * - só quem recebe pode `ack`/`ring`/`accept`/`reject`;
 * - `end` vale para os dois lados a partir de ACCEPTED/ACTIVE/DISCONNECTED;
 * - `timeout`/`disconnect` são do sistema (o servidor valida os prazos);
 * - ações redundantes no mesmo estado são no-op idempotente.
 */
export function transition(
  current: ConversationState,
  action: ConversationAction,
  actor: CallActor,
): Transition | null {
  if (TERMINAL_STATES.includes(current)) return null;

  switch (current) {
    case "IDLE":
      if (action === "call" && actor === "caller") return { next: "CALLING" };
      return null;

    case "CALLING":
      if (action === "ack" && actor === "callee") return { next: "ACKNOWLEDGED" };
      if (action === "ring" && actor === "callee") return { next: "RINGING" };
      if (action === "reject" && actor === "callee")
        return { next: "REJECTED", endReason: "rejected" };
      if (action === "cancel" && actor === "caller")
        return { next: "CANCELED", endReason: "canceled" };
      if (action === "timeout" && actor === "system")
        return { next: "TIMEOUT", endReason: "timeout" };
      return null;

    case "ACKNOWLEDGED":
      if (action === "ring" && actor === "callee") return { next: "RINGING" };
      if (action === "reject" && actor === "callee")
        return { next: "REJECTED", endReason: "rejected" };
      if (action === "cancel" && actor === "caller")
        return { next: "CANCELED", endReason: "canceled" };
      if (action === "timeout" && actor === "system")
        return { next: "TIMEOUT", endReason: "timeout" };
      return null;

    case "RINGING":
      if (action === "accept" && actor === "callee") return { next: "ACCEPTED" };
      if (action === "reject" && actor === "callee")
        return { next: "REJECTED", endReason: "rejected" };
      if (action === "cancel" && actor === "caller")
        return { next: "CANCELED", endReason: "canceled" };
      if (action === "timeout" && actor === "system")
        return { next: "TIMEOUT", endReason: "timeout" };
      return null;

    case "ACCEPTED":
      // Os dois lados confirmam o estabelecimento; activate é idempotente.
      if (action === "activate" && actor !== "system") return { next: "ACTIVE" };
      if (action === "end" && actor !== "system")
        return {
          next: "ENDED",
          endReason: actor === "caller" ? "ended_by_caller" : "ended_by_callee",
        };
      if (action === "cancel" && actor === "caller")
        return { next: "CANCELED", endReason: "canceled" };
      if (action === "timeout" && actor === "system")
        return { next: "TIMEOUT", endReason: "timeout" };
      return null;

    case "ACTIVE":
      if (action === "activate" && actor !== "system") return { next: "ACTIVE" }; // idempotente
      if (action === "end" && actor !== "system")
        return {
          next: "ENDED",
          endReason: actor === "caller" ? "ended_by_caller" : "ended_by_callee",
        };
      if (action === "timeout" && actor === "system")
        return { next: "TIMEOUT", endReason: "timeout" };
      if (action === "disconnect" && actor === "system") return { next: "DISCONNECTED" };
      return null;

    case "DISCONNECTED":
      if (action === "reconnect" && actor !== "system") return { next: "ACTIVE" };
      if (action === "end" && actor !== "system")
        return {
          next: "ENDED",
          endReason: actor === "caller" ? "ended_by_caller" : "ended_by_callee",
        };
      if (action === "timeout" && actor === "system")
        return { next: "TIMEOUT", endReason: "timeout" };
      return null;

    default:
      return null;
  }
}

/** O turno é transitório: fases válidas só dentro de ACTIVE. */
export function nextTurnPhase(current: TurnPhase, speaking: boolean): TurnPhase {
  if (speaking) return "USER_SPEAKING";
  if (current === "USER_SPEAKING") return "PROCESSING";
  return current;
}

export function isCallPhase(state: ConversationState): boolean {
  return state === "CALLING" || state === "ACKNOWLEDGED" || state === "RINGING";
}

export function isConversationLive(state: ConversationState): boolean {
  return state === "ACCEPTED" || state === "ACTIVE" || state === "DISCONNECTED";
}
