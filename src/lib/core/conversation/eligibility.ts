/**
 * CORE / Conversation eligibility — regras PURAS de presença, disponibilidade
 * e elegibilidade no ponto de atendimento.
 *
 * Separação obrigatória (nunca colapsar em um único conceito):
 * - Presence     → "quem está conectado ao ponto?"
 * - Availability → "quem pode receber uma chamada?"
 * - Conversation → "existe chamada e em que estado ela está?"
 *
 * Regra de ouro: sem duas pontas conectadas E disponíveis não existe ligação.
 * Um único participante conectado é um participante AGUARDANDO — nunca
 * "ligando", "chamando" ou "procurando atendente".
 */

export type ConnectionState = "ONLINE" | "RECONNECTING" | "OFFLINE";
export type AvailabilityState = "AVAILABLE" | "BUSY" | "AWAY";

/** Depois deste silêncio a presença deixa de valer como "conectado". */
export const PRESENCE_ONLINE_SECONDS = 20;
/** Depois deste silêncio a presença é considerada encerrada. */
export const PRESENCE_OFFLINE_SECONDS = 60;

export interface Participant {
  identity: string;
  /** Papel no canal realtime (host/guest) — não é papel de conta. */
  role: "host" | "guest";
  /** Lado do produto: quem visita e quem atende. */
  party: "tourist" | "merchant";
  displayName: string | null;
  /** Disponibilidade declarada pela própria ponta (ou pelo perfil de atendente). */
  availability: AvailabilityState;
  lastSeenAt: string;
}

export interface LiveParticipant extends Participant {
  connection: ConnectionState;
  /** Conectado E disponível: pode receber uma chamada. */
  eligible: boolean;
}

/** Conexão derivada do último sinal de vida — nunca do que o cliente afirma. */
export function connectionFor(lastSeenAt: string, now: Date = new Date()): ConnectionState {
  const silence = (now.getTime() - new Date(lastSeenAt).getTime()) / 1000;
  if (silence <= PRESENCE_ONLINE_SECONDS) return "ONLINE";
  if (silence <= PRESENCE_OFFLINE_SECONDS) return "RECONNECTING";
  return "OFFLINE";
}

export function toLiveParticipants(
  participants: readonly Participant[],
  now: Date = new Date(),
): LiveParticipant[] {
  return participants.map((p) => {
    const connection = connectionFor(p.lastSeenAt, now);
    return {
      ...p,
      connection,
      // ONLINE não é promovido automaticamente a AVAILABLE.
      eligible: connection === "ONLINE" && p.availability === "AVAILABLE",
    };
  });
}

/** Contrapontas elegíveis: conectadas, disponíveis e diferentes de mim. */
export function eligibleCounterparts(
  participants: readonly Participant[],
  selfIdentity: string,
  now: Date = new Date(),
): LiveParticipant[] {
  return toLiveParticipants(participants, now)
    .filter((p) => p.identity !== selfIdentity && p.eligible)
    // Quem está esperando há mais tempo é candidato natural (round-robin justo).
    .sort((a, b) => new Date(a.lastSeenAt).getTime() - new Date(b.lastSeenAt).getTime());
}

export type PointWaitingReason =
  /** Ninguém mais está conectado ao ponto. */
  | "no_counterpart"
  /** Há alguém conectado, mas ninguém disponível para receber. */
  | "no_availability"
  /** Há contraponta elegível: iniciar conversa é uma ação válida. */
  | "none";

export interface PointReadiness {
  /** Existe outra pessoa conectada (independente de disponibilidade). */
  counterpartPresent: boolean;
  /** Existe outra pessoa conectada E disponível. */
  counterpartAvailable: boolean;
  /** A ação "Iniciar conversa" pode existir nesta tela. */
  canStartCall: boolean;
  waiting: PointWaitingReason;
  counterparts: LiveParticipant[];
}

/**
 * Leitura do ponto do meu ponto de vista. É esta função que decide se o botão
 * de iniciar conversa pode existir — nunca o texto da interface.
 */
export function pointReadiness(
  participants: readonly Participant[],
  selfIdentity: string,
  now: Date = new Date(),
): PointReadiness {
  const others = toLiveParticipants(participants, now).filter((p) => p.identity !== selfIdentity);
  const present = others.filter((p) => p.connection !== "OFFLINE");
  const counterparts = others
    .filter((p) => p.eligible)
    .sort((a, b) => new Date(a.lastSeenAt).getTime() - new Date(b.lastSeenAt).getTime());

  const counterpartPresent = present.length > 0;
  const counterpartAvailable = counterparts.length > 0;

  return {
    counterpartPresent,
    counterpartAvailable,
    canStartCall: counterpartAvailable,
    waiting: counterpartAvailable ? "none" : counterpartPresent ? "no_availability" : "no_counterpart",
    counterparts,
  };
}

/**
 * Eleição do destinatário. `preferredOrder` são identidades já ranqueadas por
 * dispatch.server.ts (`rankAttendants`); quem não estiver elegível é ignorado.
 * Sem candidatos elegíveis não existe destinatário — e, portanto, não existe
 * DESTINATION_FOUND nem RINGING.
 */
export function electCallee(
  participants: readonly Participant[],
  selfIdentity: string,
  preferredOrder: readonly string[] = [],
  now: Date = new Date(),
): LiveParticipant | null {
  const candidates = eligibleCounterparts(participants, selfIdentity, now);
  if (candidates.length === 0) return null;
  for (const identity of preferredOrder) {
    const match = candidates.find((c) => c.identity === identity);
    if (match) return match;
  }
  return candidates[0] ?? null;
}
