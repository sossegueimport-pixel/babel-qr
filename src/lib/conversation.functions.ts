/**
 * Conversation functions — porta de entrada da máquina de conversa.
 *
 * Autorização: o chamador precisa provar participação na sala —
 * ownership da sessão (mesma raiz de authorization.server) ou prova de
 * demo (demoCode + demoToken). A sala é derivada no servidor; o cliente
 * nunca envia room_key nem papel de ator.
 */
import { createServerFn } from "@tanstack/react-start";
import { AppError } from "./core/errors";
import type { ConversationAction } from "./core/conversation/machine";
import type { SignalResult } from "./core/conversation/state.server";

type Db = { from: (t: string) => any };

interface ParticipantInfo {
  identity: string;
  youAre: "tourist" | "merchant";
  merchantName: string | null;
  attendantName: string | null;
  roomKey: string;
}

const VALID_ACTIONS = new Set([
  "call",
  "ack",
  "ring",
  "accept",
  "reject",
  "cancel",
  "activate",
  "end",
  "timeout",
  "disconnect",
  "activity",
]);

function parseSignalInput(data: any) {
  const action = String(data?.action ?? "") as ConversationAction;
  return {
    action: VALID_ACTIONS.has(action) ? action : null,
    eventId: String(data?.eventId ?? "").slice(0, 64),
    sessionId: data?.sessionId ? String(data.sessionId).slice(0, 64) : null,
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
  };
}

async function authorizeParticipant(db: Db, input: {
  sessionId: string | null;
  demoCode: string | null;
  demoToken: string | null;
}): Promise<ParticipantInfo> {
  // Sala de demonstração: prova por demoCode + demoToken (cada aparelho tem o seu).
  if (input.demoCode && input.demoToken) {
    const { resolveDemoRoom } = await import("./demo.server");
    const resolved = await resolveDemoRoom(db, input.demoCode, input.demoToken);
    if (!resolved) {
      const { logEvent } = await import("./logging");
      logEvent("OWNERSHIP_DENIED", { room: input.demoCode, context: "conversation" });
      throw new AppError("forbidden");
    }
    const youAre = resolved.role === "host" ? "merchant" : "tourist";
    return {
      identity: `demo:${input.demoCode}:${resolved.role}`,
      youAre,
      merchantName: null,
      attendantName: null,
      roomKey: `demo:${input.demoCode}`,
    };
  }

  // Sala por sessão: ownership da sessão (IDOR/BOLA bloqueado na raiz).
  if (!input.sessionId) throw new AppError("invalid_input");
  const { resolveOwnedSession } = await import("./sessions.functions");
  const session = await resolveOwnedSession(db, input.sessionId, {
    demoCode: input.demoCode,
    demoToken: input.demoToken,
  });

  const { resolveOptionalUserId } = await import("./core/identity.server");
  const userId = await resolveOptionalUserId();
  const identity = userId ? `user:${userId}` : `anon:${session.client_hash ?? session.id}`;

  let merchantName: string | null = null;
  let attendantName: string | null = null;
  let youAre: "tourist" | "merchant" = "tourist";

  if (session.merchant_id) {
    const { data: merchant } = await db
      .from("merchants")
      .select("name")
      .eq("id", session.merchant_id)
      .maybeSingle();
    merchantName = merchant?.name ?? null;

    if (userId) {
      const { data: member } = await db
        .from("merchant_members")
        .select("display_name, user_id")
        .eq("merchant_id", session.merchant_id)
        .eq("user_id", userId)
        .maybeSingle();
      if (member) youAre = "merchant";
    }
  }

  if (session.attendant_user_id && session.merchant_id) {
    const { data: attendant } = await db
      .from("merchant_members")
      .select("display_name")
      .eq("merchant_id", session.merchant_id)
      .eq("user_id", session.attendant_user_id)
      .maybeSingle();
    attendantName = attendant?.display_name ?? null;
  }

  return {
    identity,
    youAre,
    merchantName,
    attendantName,
    roomKey: `session:${session.id}`,
  };
}

export const signalConversation = createServerFn({ method: "POST" })
  .inputValidator(parseSignalInput)
  .handler(async ({ data }) => {
    if (!data.action) throw new AppError("invalid_input");
    if (!data.eventId) throw new AppError("invalid_input");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { applyRoomSignal } = await import("./core/conversation/state.server");

    const participant = await authorizeParticipant(supabaseAdmin, data);
    const result = await applyRoomSignal(supabaseAdmin, {
      roomKey: participant.roomKey,
      action: data.action,
      identity: participant.identity,
      eventId: data.eventId,
    });

    return { ...result, youAre: participant.youAre };
  });

export interface ConversationStateResponse extends SignalResult {
  youAre: "tourist" | "merchant";
  merchantName: string | null;
  attendantName: string | null;
  timeouts: {
    inactivityTimeoutSeconds: number;
    warningBeforeTimeoutSeconds: number;
    ringTimeoutSeconds: number;
    ackTimeoutSeconds: number;
  };
}

export const getConversationState = createServerFn({ method: "GET" })
  .inputValidator((data: any) => ({
    sessionId: data?.sessionId ? String(data.sessionId).slice(0, 64) : null,
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
  }))
  .handler(async ({ data }): Promise<ConversationStateResponse> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getRoomState, getConversationTimeouts } = await import("./core/conversation/state.server");

    const participant = await authorizeParticipant(supabaseAdmin, data);
    const [state, timeouts] = await Promise.all([
      getRoomState(supabaseAdmin, participant.roomKey, participant.identity),
      getConversationTimeouts(supabaseAdmin),
    ]);

    return {
      ...state,
      youAre: participant.youAre,
      merchantName: participant.merchantName,
      attendantName: participant.attendantName,
      timeouts,
    };
  });
