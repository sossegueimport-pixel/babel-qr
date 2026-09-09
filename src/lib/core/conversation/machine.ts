/**
 * Máquina de estados da conversa — módulo puro, sem React e sem rede.
 * A MESMA tabela de transições é usada pelo cliente (otimista) e pelo
 * servidor (autoritativo). O cliente envia AÇÕES, nunca estados.
 *
 * Regra de ouro do produto (prevalece sobre qualquer comportamento de tela):
 * sem duas pontas conectadas e elegíveis não existe ligação. Por isso não
 * existe estado "CALLING": pedir atendimento leva a SEARCHING, e só depois
 * de o SERVIDOR eleger e persistir o destinatário aparecem
 * DESTINATION_FOUND e RINGING.
 *
 * Dois planos deliberadamente separados:
 * - Estados PERSISTENTES da conversa (gravados no servidor).
 * - Estados TRANSITÓRIOS de mídia/turno (só realtime, nunca persistidos).
 */

export type ConversationState =
  | "IDLE"
  /** Existe solicitação de atendimento; o destinatário ainda não foi eleito. */
  | "SEARCHING"
  /** O servidor determinou e persistiu o destinatário. */
  | "DESTINATION_FOUND"
  | "RINGING"
  | "ACKNOWLEDGED"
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
  /** Pedido humano de atendimento — NÃO significa que alguém está sendo chamado. */
  | "call"
  /** Só o servidor: destinatário eleito e persistido. */
  | "destination_found"
  /** Só o servidor: nenhum candidato elegível; a busca volta a IDLE. */
  | "no_destination"
  /** Só o servidor: o destinatário eleito passa a ser chamado. */
  | "ring"
  /** Confirmação técnica de recebimento pelo destinatário (não é aceite). */
  | "ack"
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
  | "disconnected"
  | "no_destination";

export const TERMINAL_STATES: readonly ConversationState[] = [
  "REJECTED",
  "CANCELED",
  "ENDED",
  "TIMEOUT",
];

/** Ações que somente o servidor pode originar (o cliente nunca as envia). */
export const SERVER_ONLY_ACTIONS: readonly ConversationAction[] = [
  "destination_found",
  "no_destination",
  "ring",
  "timeout",
  "disconnect",
];

export interface Transition {
  next: ConversationState;
  endReason?: EndReason;
}

function endedBy(actor: CallActor): Transition {
  return {
    next: "ENDED",
    endReason: actor === "caller" ? "ended_by_caller" : "ended_by_callee",
  };
}

const CANCELED: Transition = { next: "CANCELED", endReason: "canceled" };
const REJECTED: Transition = { next: "REJECTED", endReason: "rejected" };
const TIMEOUT: Transition = { next: "TIMEOUT", endReason: "timeout" };

/**
 * Transição permitida? Retorna o destino ou null.
 * Regras de papel:
 * - só quem pediu atendimento pode `cancel`;
 * - só quem recebe pode `ack`/`accept`/`reject`;
 * - `destination_found`/`no_destination`/`ring` são exclusivos do servidor,
 *   porque dependem de presença, disponibilidade e elegibilidade reais;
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
      // Pedir atendimento nunca chama ninguém: apenas abre a busca.
      if (action === "call" && actor === "caller") return { next: "SEARCHING" };
      return null;

    case "SEARCHING":
      if (action === "destination_found" && actor === "system")
        return { next: "DESTINATION_FOUND" };
      // Nenhum candidato elegível: a conversa volta a IDLE e a pessoa
      // continua presente no ponto, apenas aguardando.
      if (action === "no_destination" && actor === "system") return { next: "IDLE" };
      if (action === "cancel" && actor === "caller") return CANCELED;
      if (action === "timeout" && actor === "system") return TIMEOUT;
      return null;

    case "DESTINATION_FOUND":
      if (action === "ring" && actor === "system") return { next: "RINGING" };
      if (action === "reject" && actor === "callee") return REJECTED;
      if (action === "cancel" && actor === "caller") return CANCELED;
      if (action === "timeout" && actor === "system") return TIMEOUT;
      return null;

    case "RINGING":
      if (action === "ack" && actor === "callee") return { next: "ACKNOWLEDGED" };
      if (action === "accept" && actor === "callee") return { next: "ACCEPTED" };
      if (action === "reject" && actor === "callee") return REJECTED;
      if (action === "cancel" && actor === "caller") return CANCELED;
      if (action === "timeout" && actor === "system") return TIMEOUT;
      return null;

    case "ACKNOWLEDGED":
      if (action === "accept" && actor === "callee") return { next: "ACCEPTED" };
      if (action === "reject" && actor === "callee") return REJECTED;
      if (action === "cancel" && actor === "caller") return CANCELED;
      if (action === "timeout" && actor === "system") return TIMEOUT;
      return null;

    case "ACCEPTED":
      // Os dois lados confirmam o estabelecimento; activate é idempotente.
      if (action === "activate" && actor !== "system") return { next: "ACTIVE" };
      if (action === "end" && actor !== "system") return endedBy(actor);
      if (action === "cancel" && actor === "caller") return CANCELED;
      if (action === "timeout" && actor === "system") return TIMEOUT;
      return null;

    case "ACTIVE":
      if (action === "activate" && actor !== "system") return { next: "ACTIVE" }; // idempotente
      if (action === "end" && actor !== "system") return endedBy(actor);
      if (action === "timeout" && actor === "system") return TIMEOUT;
      if (action === "disconnect" && actor === "system") return { next: "DISCONNECTED" };
      return null;

    case "DISCONNECTED":
      if (action === "reconnect" && actor !== "system") return { next: "ACTIVE" };
      if (action === "end" && actor !== "system") return endedBy(actor);
      if (action === "timeout" && actor === "system") return TIMEOUT;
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

/** Existe um pedido de atendimento em curso (com ou sem destinatário eleito). */
export function isCallPhase(state: ConversationState): boolean {
  return (
    state === "SEARCHING" ||
    state === "DESTINATION_FOUND" ||
    state === "RINGING" ||
    state === "ACKNOWLEDGED"
  );
}

/** Buscando destinatário: ninguém está sendo chamado ainda. */
export function isSearching(state: ConversationState): boolean {
  return state === "SEARCHING";
}

/** Já existe destinatário eleito e persistido pelo servidor. */
export function hasDestination(state: ConversationState): boolean {
  return (
    state === "DESTINATION_FOUND" ||
    state === "RINGING" ||
    state === "ACKNOWLEDGED" ||
    state === "ACCEPTED" ||
    state === "ACTIVE" ||
    state === "DISCONNECTED"
  );
}

export function isConversationLive(state: ConversationState): boolean {
  return state === "ACCEPTED" || state === "ACTIVE" || state === "DISCONNECTED";
}

export function isServerOnlyAction(action: ConversationAction): boolean {
  return SERVER_ONLY_ACTIONS.includes(action);
}
