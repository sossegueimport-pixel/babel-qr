/**
 * CORE / Conversation state (servidor) — fonte autoritativa do estado
 * compartilhado da conversa, por sala (demo code ou sessionId).
 *
 * Regras:
 * - Transições validadas pela máquina pura (machine.ts); o servidor é o
 *   único que incrementa state_sequence.
 * - Papel (caller/callee) derivado de caller_identity gravado no servidor,
 *   nunca de campo enviado pelo cliente.
 * - Timeout/disconnect (ator "system") exigem validação de tempo no servidor.
 * - A escrita usa supabaseAdmin (RLS sem políticas em conversation_rooms).
 */
import { AppError } from "../errors";
import { logEvent } from "../../logging";
import {
  transition,
  isCallPhase,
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
  end_reason: EndReason | null;
  last_activity_at: string;
  state_updated_at: string;
}

export interface SignalResult {
  state: ConversationState;
  sequence: number;
  endReason: EndReason | null;
  isCaller: boolean;
  changed: boolean;
  stateUpdatedAt: string;
  lastActivityAt: string;
}

async function loadRoom(db: AnyClient, roomKey: string): Promise<RoomRow | null> {
  const { data } = await db
    .from("conversation_rooms")
    .select("id, room_key, state, state_sequence, caller_identity, end_reason, last_activity_at, state_updated_at")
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

/**
 * Aplica uma ação à sala. `identity` é a identidade do participante já
 * autorizada pelo chamador (ownership de sessão ou prova de demo).
 */
export async function applyRoomSignal(
  db: AnyClient,
  args: {
    roomKey: string;
    action: ConversationAction;
    identity: string;
    eventId: string;
  },
): Promise<SignalResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  let room = await loadRoom(db, args.roomKey);

  logEvent("CONVERSATION_DIAGNOSTIC", {
    step: "server_received",
    room: maskDiagnosticId(args.roomKey),
    event: maskDiagnosticId(args.eventId),
    action: args.action,
    sender: maskDiagnosticId(args.identity),
    sequence: room?.state_sequence ?? 0,
  });

  // Atividade humana sem mudança de estado (reset do timer de inatividade).
  if (args.action === "activity") {
    if (!room) throw new AppError("not_found");
    if (!(room.state === "ACTIVE" || room.state === "ACCEPTED")) {
      return resultOf(room, args.identity, false);
    }
    await db
      .from("conversation_rooms")
      .update({ last_activity_at: nowIso })
      .eq("id", room.id);
    return resultOf({ ...room, last_activity_at: nowIso }, args.identity, false);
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

  const isNewCycle = args.action === "call" && effectiveState === "IDLE";
  const nextSequence = (room?.state_sequence ?? 0) + 1;
  const nextRow = {
    state: t.next,
    state_sequence: nextSequence,
    caller_identity: isNewCycle ? args.identity : room?.caller_identity ?? args.identity,
    end_reason: t.endReason ?? null,
    state_updated_at: nowIso,
    last_activity_at: HUMAN_ACTIONS.has(args.action) ? nowIso : room?.last_activity_at ?? nowIso,
  };

  if (!room) {
    await db.from("conversation_rooms").insert({ room_key: args.roomKey, ...nextRow });
  } else {
    await db.from("conversation_rooms").update(nextRow).eq("id", room.id);
  }

  logEvent("CONVERSATION_STATE_CHANGED", {
    room: maskDiagnosticId(args.roomKey),
    from: effectiveState,
    to: t.next,
    action: args.action,
    actor,
    sequence: nextSequence,
  });
  logEvent("CONVERSATION_DIAGNOSTIC", {
    step: "server_persisted",
    room: maskDiagnosticId(args.roomKey),
    event: maskDiagnosticId(args.eventId),
    action: args.action,
    sender: maskDiagnosticId(args.identity),
    sequence: nextSequence,
    status: t.next,
  });

  return resultOf(
    {
      ...(room ?? { id: "", room_key: args.roomKey }),
      ...nextRow,
    } as RoomRow,
    args.identity,
    true,
  );
}

function resultOf(room: RoomRow, identity: string, changed: boolean): SignalResult {
  return {
    state: room.state,
    sequence: room.state_sequence,
    endReason: room.end_reason,
    isCaller: room.caller_identity === identity,
    changed,
    stateUpdatedAt: room.state_updated_at,
    lastActivityAt: room.last_activity_at,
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
    if ((room.state === "ACTIVE" || room.state === "ACCEPTED") && elapsedSinceActivity >= timeouts.inactivityTimeoutSeconds) return;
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
    return {
      state: "IDLE",
      sequence: 0,
      endReason: null,
      isCaller: false,
      changed: false,
      stateUpdatedAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
    };
  }
  return resultOf(room, identity, false);
}
