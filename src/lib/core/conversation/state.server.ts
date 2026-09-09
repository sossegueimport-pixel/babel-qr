/**
 * CORE / Conversation state (servidor) — fonte autoritativa do estado
 * compartilhado da conversa, por sala (demo code ou sessionId).
 *
 * Regras:
 * - Transições validadas pela máquina pura (machine.ts); o servidor é o
 *   único que incrementa state_sequence.
 * - Papel (caller/callee) derivado de caller_identity/callee_identity
 *   gravados no servidor, nunca de campo enviado pelo cliente.
 * - Pedir atendimento NÃO chama ninguém: leva a SEARCHING. Só depois de
 *   eleger e persistir um destinatário elegível existem DESTINATION_FOUND e
 *   RINGING. Sem candidato, a conversa volta a IDLE e a pessoa continua
 *   presente no ponto, apenas aguardando.
 * - Idempotência por event_id: o mesmo evento nunca é aplicado duas vezes.
 * - Timeout/disconnect (ator "system") exigem validação de tempo no servidor.
 * - A escrita usa supabaseAdmin (RLS sem políticas em conversation_rooms).
 */
import { AppError } from "../errors";
import { logEvent } from "../../logging";
import {
  transition,
  isCallPhase,
  isServerOnlyAction,
  TERMINAL_STATES,
  type CallActor,
  type ConversationAction,
  type ConversationState,
  type EndReason,
} from "./machine";

type AnyClient = { from: (table: string) => any };

function maskDiagnosticId(value: string) {
  if (value.length <= 8) return `${value.slice(0, 3)}…`;
  return `${value.slice(0, 6)}…${value.slice(-3)}`;
}

export interface ConversationTimeouts {
  inactivityTimeoutSeconds: number;
  warningBeforeTimeoutSeconds: number;
  ringTimeoutSeconds: number;
  ackTimeoutSeconds: number;
}

export const DEFAULT_TIMEOUTS: ConversationTimeouts = {
  inactivityTimeoutSeconds: 180,
  warningBeforeTimeoutSeconds: 30,
  ringTimeoutSeconds: 45,
  ackTimeoutSeconds: 8,
};

/** Timeouts configuráveis pelo admin; fallback para defaults seguros. */
export async function getConversationTimeouts(db: AnyClient): Promise<ConversationTimeouts> {
  const { data } = await db
    .from("admin_settings")
    .select("value")
    .eq("key", "conversation_timeouts")
    .maybeSingle();
  const v = (data?.value ?? {}) as Record<string, unknown>;
  const num = (k: string, fallback: number) => {
    const n = Number(v[k]);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  return {
    inactivityTimeoutSeconds: num("inactivity_timeout_seconds", DEFAULT_TIMEOUTS.inactivityTimeoutSeconds),
    warningBeforeTimeoutSeconds: num("warning_before_timeout_seconds", DEFAULT_TIMEOUTS.warningBeforeTimeoutSeconds),
    ringTimeoutSeconds: num("ring_timeout_seconds", DEFAULT_TIMEOUTS.ringTimeoutSeconds),
    ackTimeoutSeconds: num("ack_timeout_seconds", DEFAULT_TIMEOUTS.ackTimeoutSeconds),
  };
}

export interface RoomRow {
  id: string;
  room_key: string;
  state: ConversationState;
  state_sequence: number;
  caller_identity: string | null;
  callee_identity: string | null;
  end_reason: EndReason | null;
  last_event_id: string | null;
  last_activity_at: string;
  state_updated_at: string;
  destination_found_at: string | null;
}

/** Por que a interface deve manter a pessoa aguardando em vez de chamar. */
export type ConversationNotice = "no_counterpart" | "no_availability" | null;

export interface SignalResult {
  state: ConversationState;
  sequence: number;
  endReason: EndReason | null;
  isCaller: boolean;
  isCallee: boolean;
  changed: boolean;
  stateUpdatedAt: string;
  lastActivityAt: string;
  /** Preenchido quando um pedido de atendimento não encontrou destinatário. */
  notice: ConversationNotice;
}

const ROOM_COLUMNS =
  "id, room_key, state, state_sequence, caller_identity, callee_identity, end_reason, last_event_id, last_activity_at, state_updated_at, destination_found_at";

async function loadRoom(db: AnyClient, roomKey: string): Promise<RoomRow | null> {
  const { data } = await db
    .from("conversation_rooms")
    .select(ROOM_COLUMNS)
    .eq("room_key", roomKey)
    .maybeSingle();
  return (data as RoomRow | null) ?? null;
}

const HUMAN_ACTIONS: ReadonlySet<ConversationAction> = new Set([
  "call",
  "accept",
  "reject",
  "cancel",
  "end",
  "activate",
]);

/** Destinatário eleito pelo servidor a partir de presença + disponibilidade. */
export interface DestinationCandidate {
  identity: string;
  displayName?: string | null;
}

export interface ApplySignalArgs {
  roomKey: string;
  action: ConversationAction;
  identity: string;
  eventId: string;
  /**
   * Eleição do destinatário. Obrigatória para `call`: sem ela (ou retornando
   * null) não existe DESTINATION_FOUND nem RINGING — apenas espera.
   */
  elect?: (() => Promise<DestinationCandidate | null>) | undefined;
  /** Distingue "ninguém conectado" de "ninguém disponível" na mensagem. */
  waitingReason?: ConversationNotice;
  /**
   * Validação final antes de ACTIVE (autorização, crédito, concorrência).
   * Deve lançar AppError; nunca derruba presença nem desconecta do ponto.
   */
  assertCanActivate?: (() => Promise<void>) | undefined;
}

/**
 * Aplica uma ação à sala. `identity` é a identidade do participante já
 * autorizada pelo chamador (ownership de sessão ou prova de demo).
 */
export async function applyRoomSignal(
  db: AnyClient,
  args: ApplySignalArgs,
): Promise<SignalResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  const room = await loadRoom(db, args.roomKey);

  logEvent("CONVERSATION_DIAGNOSTIC", {
    step: "server_received",
    room: maskDiagnosticId(args.roomKey),
    event: maskDiagnosticId(args.eventId),
    action: args.action,
    sender: maskDiagnosticId(args.identity),
    sequence: room?.state_sequence ?? 0,
  });

  // O cliente jamais origina ações de servidor (eleição, ring, timeout…).
  if (isServerOnlyAction(args.action) && args.action !== "timeout" && args.action !== "disconnect") {
    throw new AppError("forbidden");
  }

  // Idempotência: reenvio do mesmo evento devolve o estado atual sem reaplicar.
  if (room && args.eventId && room.last_event_id === args.eventId) {
    return resultOf(room, args.identity, false, null);
  }

  // Atividade humana sem mudança de estado (reset do timer de inatividade).
  if (args.action === "activity") {
    if (!room) throw new AppError("not_found");
    if (!(room.state === "ACTIVE" || room.state === "ACCEPTED")) {
      return resultOf(room, args.identity, false, null);
    }
    await db.from("conversation_rooms").update({ last_activity_at: nowIso }).eq("id", room.id);
    return resultOf({ ...room, last_activity_at: nowIso }, args.identity, false, null);
  }

  // Novo ciclo: estado terminal (ou sala inexistente) comporta-se como IDLE.
  const effectiveState: ConversationState =
    !room || TERMINAL_STATES.includes(room.state) ? "IDLE" : room.state;

  let actor: CallActor;
  if (args.action === "timeout" || args.action === "disconnect") {
    actor = "system";
  } else if (effectiveState === "IDLE" && args.action === "call") {
    actor = "caller";
  } else {
    if (!room) throw new AppError("not_found");
    actor = room.caller_identity === args.identity ? "caller" : "callee";
    // Só o destinatário eleito responde à chamada; ninguém mais.
    if (actor === "callee" && room.callee_identity && room.callee_identity !== args.identity) {
      logEvent("CONVERSATION_TRANSITION_DENIED", {
        roomKey: args.roomKey,
        action: args.action,
        reason: "not_the_elected_callee",
      });
      throw new AppError("forbidden");
    }
  }

  // Timeouts/disconnect precisam de validação temporal no servidor.
  if (actor === "system") {
    if (!room) throw new AppError("not_found");
    await assertSystemActionAllowed(db, room, args.action, now);
  }

  const t = transition(effectiveState, args.action, actor);
  if (!t) {
    logEvent("CONVERSATION_TRANSITION_DENIED", {
      roomKey: args.roomKey,
      action: args.action,
      state: effectiveState,
      actor,
    });
    throw new AppError("forbidden");
  }

  // Antes de ACTIVE: autorização, crédito e concorrência. Falhar aqui não
  // desconecta ninguém do ponto — só impede o início do relógio faturável.
  if (t.next === "ACTIVE" && effectiveState !== "ACTIVE" && args.assertCanActivate) {
    await args.assertCanActivate();
  }

  const isNewCycle = args.action === "call" && effectiveState === "IDLE";
  let current = await persist(db, room, args.roomKey, {
    state: t.next,
    sequence: (room?.state_sequence ?? 0) + 1,
    callerIdentity: isNewCycle ? args.identity : room?.caller_identity ?? args.identity,
    calleeIdentity: isNewCycle ? null : room?.callee_identity ?? null,
    endReason: t.endReason ?? null,
    nowIso,
    lastActivityAt: HUMAN_ACTIONS.has(args.action) ? nowIso : room?.last_activity_at ?? nowIso,
    eventId: args.eventId,
    destinationFoundAt: isNewCycle ? null : room?.destination_found_at ?? null,
  });

  logTransition(args.roomKey, effectiveState, t.next, args.action, actor, current.state_sequence);

  // SEARCHING é resolvido no mesmo pedido: eleger destinatário ou aguardar.
  let notice: ConversationNotice = null;
  if (current.state === "SEARCHING") {
    const candidate = args.elect ? await args.elect() : null;

    if (!candidate) {
      current = await persist(db, current, args.roomKey, {
        state: "IDLE",
        sequence: current.state_sequence + 1,
        callerIdentity: current.caller_identity,
        calleeIdentity: null,
        endReason: null,
        nowIso,
        lastActivityAt: current.last_activity_at,
        eventId: `${args.eventId}:no-destination`,
        destinationFoundAt: null,
      });
      notice = args.waitingReason ?? "no_counterpart";
      logTransition(args.roomKey, "SEARCHING", "IDLE", "no_destination", "system", current.state_sequence);
    } else {
      current = await persist(db, current, args.roomKey, {
        state: "DESTINATION_FOUND",
        sequence: current.state_sequence + 1,
        callerIdentity: current.caller_identity,
        calleeIdentity: candidate.identity,
        endReason: null,
        nowIso,
        lastActivityAt: current.last_activity_at,
        eventId: `${args.eventId}:destination`,
        destinationFoundAt: nowIso,
      });
      logTransition(args.roomKey, "SEARCHING", "DESTINATION_FOUND", "destination_found", "system", current.state_sequence);

      current = await persist(db, current, args.roomKey, {
        state: "RINGING",
        sequence: current.state_sequence + 1,
        callerIdentity: current.caller_identity,
        calleeIdentity: candidate.identity,
        endReason: null,
        nowIso,
        lastActivityAt: current.last_activity_at,
        eventId: `${args.eventId}:ring`,
        destinationFoundAt: current.destination_found_at,
      });
      logTransition(args.roomKey, "DESTINATION_FOUND", "RINGING", "ring", "system", current.state_sequence);
    }
  }

  logEvent("CONVERSATION_DIAGNOSTIC", {
    step: "server_persisted",
    room: maskDiagnosticId(args.roomKey),
    event: maskDiagnosticId(args.eventId),
    action: args.action,
    sender: maskDiagnosticId(args.identity),
    sequence: current.state_sequence,
    status: current.state,
  });

  return resultOf(current, args.identity, true, notice);
}

interface PersistInput {
  state: ConversationState;
  sequence: number;
  callerIdentity: string | null;
  calleeIdentity: string | null;
  endReason: EndReason | null;
  nowIso: string;
  lastActivityAt: string;
  eventId: string;
  destinationFoundAt: string | null;
}

async function persist(
  db: AnyClient,
  room: RoomRow | null,
  roomKey: string,
  input: PersistInput,
): Promise<RoomRow> {
  const next = {
    state: input.state,
    state_sequence: input.sequence,
    caller_identity: input.callerIdentity,
    callee_identity: input.calleeIdentity,
    end_reason: input.endReason,
    last_event_id: input.eventId,
    state_updated_at: input.nowIso,
    last_activity_at: input.lastActivityAt,
    destination_found_at: input.destinationFoundAt,
  };

  if (!room || !room.id) {
    const { data } = await db
      .from("conversation_rooms")
      .insert({ room_key: roomKey, ...next })
      .select(ROOM_COLUMNS)
      .maybeSingle();
    return (data as RoomRow | null) ?? ({ id: "", room_key: roomKey, ...next } as RoomRow);
  }

  await db.from("conversation_rooms").update(next).eq("id", room.id);
  return { ...room, ...next } as RoomRow;
}

function logTransition(
  roomKey: string,
  from: ConversationState,
  to: ConversationState,
  action: ConversationAction,
  actor: CallActor,
  sequence: number,
) {
  logEvent("CONVERSATION_STATE_CHANGED", {
    room: maskDiagnosticId(roomKey),
    from,
    to,
    action,
    actor,
    sequence,
  });
}

function resultOf(
  room: RoomRow,
  identity: string,
  changed: boolean,
  notice: ConversationNotice,
): SignalResult {
  return {
    state: room.state,
    sequence: room.state_sequence,
    endReason: room.end_reason,
    isCaller: room.caller_identity === identity,
    isCallee: room.callee_identity === identity,
    changed,
    stateUpdatedAt: room.state_updated_at,
    lastActivityAt: room.last_activity_at,
    notice,
  };
}

async function assertSystemActionAllowed(
  db: AnyClient,
  room: RoomRow,
  action: ConversationAction,
  now: Date,
) {
  const timeouts = await getConversationTimeouts(db);
  const elapsedSinceState = (now.getTime() - new Date(room.state_updated_at).getTime()) / 1000;
  const elapsedSinceActivity = (now.getTime() - new Date(room.last_activity_at).getTime()) / 1000;

  if (action === "timeout") {
    if (isCallPhase(room.state) && elapsedSinceState >= timeouts.ringTimeoutSeconds) return;
    if (
      (room.state === "ACTIVE" || room.state === "ACCEPTED") &&
      elapsedSinceActivity >= timeouts.inactivityTimeoutSeconds
    )
      return;
    logEvent("CONVERSATION_TRANSITION_DENIED", {
      roomKey: room.room_key,
      action,
      reason: "timeout_not_elapsed",
      elapsedSinceState,
      elapsedSinceActivity,
    });
    throw new AppError("forbidden");
  }

  if (action === "disconnect") {
    // Reportado por participante ao detectar perda de conexão do outro lado;
    // exige um período mínimo de silêncio para não derrubar conversa ativa.
    if (elapsedSinceActivity >= Math.min(60, timeouts.inactivityTimeoutSeconds)) return;
    throw new AppError("forbidden");
  }
}

export async function getRoomState(
  db: AnyClient,
  roomKey: string,
  identity: string,
): Promise<SignalResult> {
  const room = await loadRoom(db, roomKey);
  if (!room) {
    const nowIso = new Date().toISOString();
    return {
      state: "IDLE",
      sequence: 0,
      endReason: null,
      isCaller: false,
      isCallee: false,
      changed: false,
      stateUpdatedAt: nowIso,
      lastActivityAt: nowIso,
      notice: null,
    };
  }
  return resultOf(room, identity, false, null);
}
